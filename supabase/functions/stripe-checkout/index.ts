import { serve } from "std/http/server.ts";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { getCorsHeaders } from "../_shared/cors.ts";
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS,
} from "../_shared/rateLimit.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("stripe-checkout");

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: number;
    sale_price: number | null;
    sale_ends_at: string | null;
    stripe_enabled: boolean;
    image_url: string;
  };
  variant?: {
    id: string;
    size: string;
    color: string;
    price_adjustment: number;
  };
}

const isSaleActive = (product: CartItem["product"]): boolean => {
  if (product.sale_price == null) return false;
  if (product.sale_ends_at == null) return true;
  return new Date(product.sale_ends_at).getTime() > Date.now();
};

const getEffectiveUnitPrice = (
  product: CartItem["product"],
  variant?: CartItem["variant"],
): number => {
  const base = isSaleActive(product) ? product.sale_price : product.price;
  return base + (variant?.price_adjustment || 0);
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : "";
  log.info(`[STRIPE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    logStep("Function started");

    // Rate limit check - strict for payment endpoints
    const rateLimitResult = await checkCombinedRateLimit(
      req,
      "stripe-checkout",
      RATE_LIMITS.CHECKOUT,
    );
    if (!rateLimitResult.allowed) {
      logStep("Rate limit exceeded");
      return rateLimitExceededResponse(rateLimitResult, corsHeaders);
    }

    // Verify Stripe key exists
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) {
      throw new Error("STRIPE_SECRET_KEY is not configured");
    }

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    );

    // Get authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header provided");
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser(token);

    if (userError || !user?.email) {
      throw new Error("User not authenticated or email not available");
    }

    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get user's cart items
    const { data: cartItems, error: cartError } = await supabaseClient
      .from("cart_items")
      .select(
        `
        id,
        quantity,
        product:products!inner(id, name, price, sale_price, sale_ends_at, stripe_enabled, image_url),
        variant:product_variants(id, size, color, price_adjustment)
      `,
      )
      .eq("user_id", user.id);

    if (cartError) {
      logStep("Error fetching cart", { error: cartError });
      throw new Error(`Failed to fetch cart items: ${cartError.message}`);
    }

    if (!cartItems || cartItems.length === 0) {
      throw new Error("Cart is empty");
    }

    const cart = cartItems as unknown as CartItem[];
    const stripeDisabledItem = cart.find(
      (item) => item.product.stripe_enabled === false,
    );
    if (stripeDisabledItem) {
      throw new Error(
        `Stripe payments are not available for "${stripeDisabledItem.product.name}". Please use Cash on Delivery.`,
      );
    }

    logStep("Cart items fetched", { count: cartItems.length });

    // Initialize Stripe
    const stripe = new Stripe(stripeKey, {
      apiVersion: "2025-08-27.basil" as any,
    });

    // Check if customer exists
    const customers = await stripe.customers.list({
      email: user.email,
      limit: 1,
    });

    let customerId: string | undefined;
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    }

    // Calculate subtotal for discount validation
    const subtotal = cart.reduce((sum, item) => {
      return (
        sum + getEffectiveUnitPrice(item.product, item.variant) * item.quantity
      );
    }, 0);

    let discountAmount = 0;
    let couponId: string | undefined;

    // Apply discount code if provided
    const { discount_code } = await req.json().catch(() => ({}));
    if (discount_code) {
      logStep("Applying discount code", { code: discount_code });
      const { data: discountResult, error: discountError } =
        await supabaseClient.rpc("apply_discount_code", {
          p_code: discount_code,
          p_order_amount: subtotal,
        });

      if (!discountError && discountResult && discountResult.length > 0) {
        const result = discountResult[0];
        if (!result.error_message) {
          discountAmount = result.discount_amount;
          logStep("Discount applied", { amount: discountAmount });

          // Create an ephemeral Stripe coupon for this discount
          const coupon = await (stripe as any).coupons.create({
            amount_off: Math.round(discountAmount * 100),
            currency: "pkr",
            duration: "once",
            name: `Discount: ${discount_code}`,
          });
          couponId = coupon.id;
        } else {
          logStep("Discount validation failed", {
            error: result.error_message,
          });
        }
      }
    }

    // Create line items from cart
    const lineItems = cart.map((item) => {
      const finalPrice = getEffectiveUnitPrice(item.product, item.variant);

      const description = item.variant
        ? `Size: ${item.variant.size}, Color: ${item.variant.color}`
        : undefined;

      return {
        price_data: {
          currency: "pkr",
          product_data: {
            name: item.product.name,
            description,
            images: item.product.image_url
              ? [item.product.image_url]
              : undefined,
          },
          unit_amount: Math.round(finalPrice * 100), // Convert to cents
        },
        quantity: item.quantity,
      };
    });

    logStep("Line items created", { count: lineItems.length });

    // Get origin for redirect URLs
    const requestOrigin = req.headers.get("origin") || "http://localhost:8080";

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      customer_email: customerId ? undefined : user.email,
      line_items: lineItems,
      mode: "payment",
      discounts: couponId ? [{ coupon: couponId }] : undefined,
      success_url: `${requestOrigin}/order-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${requestOrigin}/cart`,
      shipping_address_collection: {
        allowed_countries: ["PK"], // Primarily Pakistan
      },
      metadata: {
        user_id: user.id,
        discount_code: discount_code || null,
      },
    });

    logStep("Checkout session created", {
      sessionId: session.id,
      url: session.url,
    });

    return new Response(
      JSON.stringify({
        url: session.url,
        sessionId: session.id,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      },
    );
  } catch (error) {
    const errorId = crypto.randomUUID();
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep(`[${errorId}] ERROR`, { message: errorMessage });

    // Map error messages to user-friendly responses
    let userMessage = "Unable to process payment. Please try again.";
    let statusCode = 500;

    if (
      errorMessage.includes("not authenticated") ||
      errorMessage.includes("authorization")
    ) {
      userMessage = "Please log in to complete your purchase.";
      statusCode = 401;
    } else if (errorMessage.includes("Cart is empty")) {
      userMessage = "Your cart is empty. Please add items before checkout.";
      statusCode = 400;
    } else if (errorMessage.includes("not available")) {
      userMessage = errorMessage;
      statusCode = 400;
    } else if (errorMessage.includes("STRIPE_SECRET_KEY")) {
      userMessage =
        "Payment system is currently unavailable. Please try again later.";
      statusCode = 503;
    }

    return new Response(
      JSON.stringify({
        error: userMessage,
        errorId,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: statusCode,
      },
    );
  }
});
