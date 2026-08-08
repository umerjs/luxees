import { serve } from "std/http/server.ts";
import Stripe, {
  StripeEvent,
  StripeCheckoutSession,
  StripePaymentIntent,
  StripeCharge,
  StripeDispute,
} from "stripe";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { createLogger } from "../_shared/logger.ts";
import { getCorsHeaders } from "../_shared/cors.ts";

const logger = createLogger("stripe-webhook");

// Stripe event types we handle
const HANDLED_EVENTS = [
  "checkout.session.completed",
  "checkout.session.expired",
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "charge.refunded",
  "charge.dispute.created",
];

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logger.info("Webhook received");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");

    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY not configured");
    }

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2025-08-27.basil" as any,
    });

    // Get the raw body for signature verification
    const body = await req.text();
    const signature = req.headers.get("stripe-signature");

    let event: StripeEvent;

    // Security: HIGH-003 fix — signature verification is ALWAYS mandatory.
    // NODE_ENV is not reliably set by Supabase Edge Functions, so we cannot
    // use it to determine environment. Unsigned webhooks are never accepted.
    if (!webhookSecret) {
      logger.error("STRIPE_WEBHOOK_SECRET not configured — rejecting webhook");
      return new Response(
        JSON.stringify({ error: "Webhook processing unavailable" }),
        {
          status: 503,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    if (!signature) {
      logger.error("Missing stripe-signature header");
      return new Response(JSON.stringify({ error: "Invalid request" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
      logger.info("Webhook signature verified", { eventType: event.type });
    } catch (err: any) {
      logger.error("Webhook signature verification failed", {
        error: err.message,
      });
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Skip unhandled event types
    if (!HANDLED_EVENTS.includes(event.type)) {
      logger.info("Unhandled event type, skipping", { eventType: event.type });
      return new Response(JSON.stringify({ received: true, handled: false }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Create Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Process the event
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as StripeCheckoutSession;
        await handleCheckoutCompleted(supabaseAdmin, stripe, session);
        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object as StripeCheckoutSession;
        await handleCheckoutExpired(supabaseAdmin, session);
        break;
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as StripePaymentIntent;
        await handlePaymentSucceeded(supabaseAdmin, paymentIntent);
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object as StripePaymentIntent;
        await handlePaymentFailed(supabaseAdmin, paymentIntent);
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object as StripeCharge;
        await handleRefund(supabaseAdmin, charge);
        break;
      }

      case "charge.dispute.created": {
        const dispute = event.data.object as StripeDispute;
        await handleDispute(supabaseAdmin, dispute);
        break;
      }

      default:
        logger.info("Event type not specifically handled", {
          eventType: event.type,
        });
    }

    return new Response(JSON.stringify({ received: true, handled: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    logger.error("Webhook processing error", error);
    return new Response(JSON.stringify({ error: "Processing error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

// Handler for successful checkout
async function handleCheckoutCompleted(
  supabase: SupabaseClient<any>,
  stripe: Stripe,
  session: StripeCheckoutSession,
) {
  logger.info("Processing checkout.session.completed", {
    sessionId: session.id,
  });

  // Security: HIGH-002 fix — use a dedicated `stripe_session_id` column
  // for deduplication instead of the free-text `notes` field which can be
  // overridden by user delivery notes.
  const { data: existingOrder } = await supabase
    .from("orders")
    .select("id, order_number")
    .eq("stripe_session_id", session.id)
    .maybeSingle();

  if (existingOrder) {
    logger.info("Order already exists for session", {
      sessionId: session.id,
      orderNumber: existingOrder.order_number,
    });
    return;
  }

  // Get user from metadata
  const userId = session.metadata?.user_id;
  if (!userId) {
    logger.error("No user_id in session metadata", { sessionId: session.id });
    return;
  }

  // Get the full session with line items
  const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
    expand: ["line_items", "shipping_details"],
  });

  // Get cart items for this user
  const { data: cartItems, error: cartError } = await supabase
    .from("cart_items")
    .select(
      `
      id,
      quantity,
      product:products!inner(id, name, price, sale_price, sale_ends_at, image_url, stock),
      variant:product_variants(id, size, color, price_adjustment, stock)
    `,
    )
    .eq("user_id", userId);

  if (cartError || !cartItems || cartItems.length === 0) {
    logger.warn("No cart items found for user", { userId, error: cartError });
    return;
  }

  const isSaleActive = (product: any): boolean => {
    if (product.sale_price == null) return false;
    if (product.sale_ends_at == null) return true;
    return new Date(product.sale_ends_at).getTime() > Date.now();
  };

  const getEffectiveUnitPrice = (product: any, variant?: any): number => {
    const base = isSaleActive(product) ? product.sale_price : product.price;
    return base + (variant?.price_adjustment || 0);
  };

  // Calculate totals
  const subtotal = cartItems.reduce((sum: number, item: any) => {
    return (
      sum + getEffectiveUnitPrice(item.product, item.variant) * item.quantity
    );
  }, 0);

  const shipping = subtotal > 100 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  // Get shipping address
  const shippingDetails =
    fullSession.shipping_details || fullSession.customer_details;
  const address = shippingDetails?.address || {};

  // Resolve the discount code (if any) so the order records the redemption
  // exactly once via the orders INSERT trigger.
  const discountCode = session.metadata?.discount_code;
  let discountCodeId: string | null = null;
  if (discountCode) {
    const { data: discountRow } = await supabase
      .from("discount_codes")
      .select("id")
      .eq("code", discountCode)
      .maybeSingle();
    discountCodeId = discountRow?.id ?? null;
    logger.info("Discount code resolved", {
      code: discountCode,
      discountCodeId,
    });
  }

  // Generate order number
  const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

  // Create order
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      user_id: userId,
      order_number: orderNumber,
      status: "processing", // Auto-confirm paid Stripe orders
      payment_method: "stripe",
      payment_status: "paid",
      total_amount: (session as any).amount_total
        ? (session as any).amount_total / 100
        : 0,
      subtotal: subtotal,
      shipping_cost: shipping,
      tax_amount: tax,
      shipping_address_line1: address.line1 || "",
      shipping_address_line2: address.line2 || null,
      shipping_city: address.city || "",
      shipping_state: address.state || "",
      shipping_postal_code: address.postal_code || "",
      shipping_country: address.country || "",
      stripe_session_id: session.id, // Security: HIGH-002 fix - dedicated column for idempotency
      discount_code_id: discountCodeId,
      notes: session.metadata?.delivery_notes || null,
    })
    .select()
    .single();

  if (orderError) {
    logger.error("Failed to create order", orderError);
    throw orderError;
  }

  logger.info("Order created via webhook", { orderId: order.id, orderNumber });

  // Create order items
  const orderItems = cartItems.map((item: any) => ({
    order_id: order.id,
    product_id: item.product.id,
    product_name: item.product.name,
    quantity: item.quantity,
    price: getEffectiveUnitPrice(item.product, item.variant),
    size: item.variant?.size || null,
    color: item.variant?.color || null,
  }));

  await supabase.from("order_items").insert(orderItems);

  // Reserve stock atomically
  // Phase 7: reserve instead of deduct — enables cancel/refund stock restoration
  for (const item of cartItems as any[]) {
    const variantId = item.variant?.id;
    const productId = item.product?.id;

    if (variantId) {
      await supabase.rpc("reserve_variant_stock_safe", {
        p_variant_id: variantId,
        p_quantity: item.quantity,
      });
    } else if (productId) {
      await supabase.rpc("reserve_product_stock_safe", {
        p_product_id: productId,
        p_quantity: item.quantity,
      });
    }
  }

  // Clear cart
  await supabase.from("cart_items").delete().eq("user_id", userId);

  // Get user email for confirmation
  const { data: profile } = await supabase
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .single();

  // Send order confirmation email
  if (profile?.email) {
    try {
      await supabase.functions.invoke("send-order-confirmation", {
        body: {
          type: "confirmation",
          orderId: order.id,
          orderNumber: order.order_number,
          userId: userId,
        },
      });
      logger.info("Order confirmation email sent");
    } catch (emailError: any) {
      logger.warn("Failed to send confirmation email", {
        error: emailError?.message,
      });
    }
  }

  logger.info("Checkout completed processing finished", { orderNumber });
}

// Handler for expired checkout
async function handleCheckoutExpired(
  supabase: SupabaseClient<any>,
  session: StripeCheckoutSession,
) {
  logger.info("Processing checkout.session.expired", { sessionId: session.id });

  const userId = session.metadata?.user_id;
  if (!userId) return;

  // Could implement abandoned cart reminder here
  logger.info("Checkout expired for user", { userId, sessionId: session.id });
}

// Handler for successful payment intent
async function handlePaymentSucceeded(
  supabase: SupabaseClient<any>,
  paymentIntent: StripePaymentIntent,
) {
  logger.info("Processing payment_intent.succeeded", {
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount,
  });

  // This is often handled by checkout.session.completed
  // But we can use this for additional logging/analytics
}

// Handler for failed payment
async function handlePaymentFailed(
  supabase: SupabaseClient<any>,
  paymentIntent: StripePaymentIntent,
) {
  logger.info("Processing payment_intent.payment_failed", {
    paymentIntentId: paymentIntent.id,
    error: paymentIntent.last_payment_error?.message,
  });

  // Could implement notification to user about failed payment
  const userId = paymentIntent.metadata?.user_id;
  if (userId) {
    // Create notification for user
    await supabase.from("notifications").insert({
      user_id: userId,
      type: "payment_failed",
      title: "Payment Failed",
      message:
        "Your recent payment attempt was unsuccessful. Please try again or use a different payment method.",
      metadata: { paymentIntentId: paymentIntent.id },
    });
  }
}

// Handler for refunds
async function handleRefund(
  supabase: SupabaseClient<any>,
  charge: StripeCharge,
) {
  logger.info("Processing charge.refunded", {
    chargeId: charge.id,
    refunded: charge.refunded,
    amountRefunded: charge.amount_refunded,
  });

  // Find order by payment intent or session
  const paymentIntentId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;

  if (!paymentIntentId) return;

  // Log the refund event
  logger.info("Refund processed", {
    chargeId: charge.id,
    paymentIntentId,
    amountRefunded: charge.amount_refunded / 100,
  });
}

// Handler for disputes
async function handleDispute(
  supabase: SupabaseClient<any>,
  dispute: StripeDispute,
) {
  logger.info("Processing charge.dispute.created", {
    disputeId: dispute.id,
    reason: dispute.reason,
    amount: dispute.amount,
  });

  // Create admin notification for disputes
  const { data: admins } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin");

  if (admins && admins.length > 0) {
    const notifications = admins.map((admin: any) => ({
      user_id: admin.user_id,
      type: "dispute_created",
      title: "New Payment Dispute",
      message: `A customer has disputed a charge of PKR ${(dispute.amount / 100).toFixed(2)}. Reason: ${dispute.reason}`,
      metadata: { disputeId: dispute.id, chargeId: dispute.charge },
    }));

    await supabase.from("notifications").insert(notifications);
  }

  logger.info("Dispute notifications sent to admins");
}
