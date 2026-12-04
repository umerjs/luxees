import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  checkCombinedRateLimit,
  rateLimitExceededResponse,
  RATE_LIMITS,
} from "../_shared/rateLimit.ts";
import { withValidation } from "../_shared/withValidation.ts";
import { uuidSchema } from "../_shared/schemas.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("checkout");

const INTERNAL_FUNCTION_SECRET = Deno.env.get("INTERNAL_FUNCTION_SECRET");

const getEffectivePrice = (product: {
  price: number;
  sale_price?: number | null;
  sale_ends_at?: string | null;
}): number => {
  const saleActive =
    product.sale_price != null &&
    (product.sale_ends_at == null ||
      new Date(product.sale_ends_at).getTime() > Date.now());
  return saleActive ? (product.sale_price as number) : product.price;
};

// Validation schemas
const CheckoutItemSchema = z.object({
  product_id: uuidSchema("Invalid product ID"),
  variant_id: uuidSchema("Invalid variant ID").optional().nullable(),
  quantity: z.number().int().positive(),
});

const GuestShippingSchema = z.object({
  email: z.string().email(),
  phone: z.string().optional(),
  full_name: z.string().min(1).max(255),
  address_line1: z.string().min(1).max(500),
  address_line2: z.string().max(500).optional(),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  postal_code: z.string().min(1).max(20),
  country: z.string().min(1).max(100),
  delivery_notes: z.string().max(1000).optional().nullable(),
});

const CheckoutRequestSchema = z.object({
  items: z.array(CheckoutItemSchema).min(1, { error: "Cart cannot be empty" }),
  customer_address_id: uuidSchema("Invalid address ID").optional(),
  guest_shipping: GuestShippingSchema.optional(),
  discount_code: z.string().optional(),
  shipping_method_id: uuidSchema("Invalid shipping method ID").optional(),
  delivery_notes: z.string().max(1000).optional().nullable(),
});

type CheckoutRequest = ReturnType<typeof CheckoutRequestSchema.parse>;

async function findAuthUserIdByEmail(
  supabaseService: any,
  email: string,
): Promise<string | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const perPage = 200;

  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabaseService.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      return null;
    }

    const users = data?.users ?? [];
    const existing = users.find(
      (user: { email?: string | null; id?: string }) =>
        user.email?.toLowerCase() === normalizedEmail,
    );

    if (existing?.id) {
      return existing.id;
    }

    if (users.length < perPage) {
      break;
    }
  }

  return null;
}

async function resolveGuestUserId(
  supabaseService: any,
  email: string,
  fullName?: string,
): Promise<string> {
  const normalizedEmail = email.trim().toLowerCase();

  const { data: existingProfile } = await supabaseService
    .from("profiles")
    .select("id")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (existingProfile?.id) {
    return existingProfile.id;
  }

  const existingAuthUserId = await findAuthUserIdByEmail(
    supabaseService,
    normalizedEmail,
  );
  if (existingAuthUserId) {
    return existingAuthUserId;
  }

  const { data: created, error } = await supabaseService.auth.admin.createUser({
    email: normalizedEmail,
    email_confirm: true,
    password: `${crypto.randomUUID()}${crypto.randomUUID()}`,
    user_metadata: {
      full_name: fullName,
      guest: true,
    },
  });

  if (error) {
    const message = error.message?.toLowerCase() || "";
    if (message.includes("already") || message.includes("exists")) {
      const retryAuthUserId = await findAuthUserIdByEmail(
        supabaseService,
        normalizedEmail,
      );
      if (retryAuthUserId) {
        return retryAuthUserId;
      }

      const { data: retryProfile } = await supabaseService
        .from("profiles")
        .select("id")
        .eq("email", normalizedEmail)
        .maybeSingle();
      if (retryProfile?.id) {
        return retryProfile.id;
      }
    }
    throw error;
  }

  if (!created?.user?.id) {
    throw new Error("Unable to create guest user");
  }

  return created.user.id;
}

const handler = async (
  req: Request,
  validatedData: CheckoutRequest | null,
  corsHeaders: Headers,
) => {
  const corsObj = Object.fromEntries(corsHeaders);

  const supabaseService = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  // Track successfully reserved items for rollback on failure
  const reservedItems: Array<{
    product_id: string;
    variant_id?: string | null;
    quantity: number;
  }> = [];

  const releaseReservedStock = async () => {
    for (const item of reservedItems) {
      try {
        if (item.variant_id) {
          await supabaseService.rpc("reserve_variant_stock_safe", {
            p_variant_id: item.variant_id,
            p_quantity: -item.quantity,
          });
        } else {
          await supabaseService.rpc("reserve_product_stock_safe", {
            p_product_id: item.product_id,
            p_quantity: -item.quantity,
          });
        }
      } catch {
        log.warn(
          `Failed to release reservation for ${item.variant_id ? "variant" : "product"} ${item.variant_id || item.product_id}`,
        );
      }
    }
  };
  try {
    const rateLimitResult = await checkCombinedRateLimit(
      req,
      "checkout",
      RATE_LIMITS.CHECKOUT,
    );
    if (!rateLimitResult.allowed) {
      log.info("Rate limit exceeded");
      return rateLimitExceededResponse(rateLimitResult, corsObj);
    }

    if (!validatedData) throw new Error("Missing validated data");

    const authHeader = req.headers.get("Authorization") || "";
    let userId: string | null = null;
    let userEmail: string | null = null;

    if (authHeader.startsWith("Bearer ")) {
      const supabaseClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        {
          global: {
            headers: { Authorization: authHeader },
          },
        },
      );

      const token = authHeader.replace("Bearer ", "");
      const {
        data: { user },
      } = await supabaseClient.auth.getUser(token);

      if (user) {
        userId = user.id;
        userEmail = user.email || null;
      }
    }

    let shippingAddress: {
      email: string;
      phone?: string;
      full_name: string;
      address_line1: string;
      address_line2?: string;
      city: string;
      state: string;
      postal_code: string;
      country: string;
    };

    if (validatedData.guest_shipping) {
      shippingAddress = validatedData.guest_shipping;
      userEmail = validatedData.guest_shipping.email;
    } else if (validatedData.customer_address_id && userId) {
      const { data: address, error: addressError } = await supabaseService
        .from("customer_addresses")
        .select("*")
        .eq("id", validatedData.customer_address_id)
        .eq("user_id", userId)
        .single();

      if (addressError || !address) {
        return new Response(
          JSON.stringify({ error: "Invalid shipping address selected." }),
          {
            status: 400,
            headers: { ...corsObj, "Content-Type": "application/json" },
          },
        );
      }

      // Get user email from profile
      const { data: profile } = await supabaseService
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .single();

      shippingAddress = {
        email: profile?.email || "",
        phone: address.phone || undefined,
        full_name: address.full_name,
        address_line1: address.address_line1,
        address_line2: address.address_line2 || undefined,
        city: address.city,
        state: address.state,
        postal_code: address.postal_code,
        country: address.country,
      };
    } else {
      return new Response(
        JSON.stringify({ error: "Shipping address is required." }),
        {
          status: 400,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    const isGuestCheckout = !userId;

    // Verify product prices and calculate totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of validatedData.items) {
      // Fetch actual product data from database
      const { data: product, error: productError } = await supabaseService
        .from("products")
        .select("name, price, sale_price, sale_ends_at, stock, reserved")
        .eq("id", item.product_id)
        .single();

      if (productError || !product) {
        return new Response(
          JSON.stringify({ error: "Invalid product in cart" }),
          {
            status: 400,
            headers: { ...corsObj, "Content-Type": "application/json" },
          },
        );
      }

      // Prices are always derived from trusted product and variant records.
      let expectedPrice = getEffectivePrice(product);
      let variantSize: string | null = null;
      let variantColor: string | null = null;

      if (item.variant_id) {
        const { data: variant } = await supabaseService
          .from("product_variants")
          .select("price_adjustment, size, color, stock, reserved")
          .eq("id", item.variant_id)
          .single();

        if (variant) {
          expectedPrice += variant.price_adjustment || 0;
          variantSize = variant.size;
          variantColor = variant.color;
        }

        // Verify variant stock availability (accounting for reserved stock)
        const availableStock =
          (variant?.stock ?? product.stock) -
          (variant?.reserved ?? product.reserved ?? 0);
        if (availableStock < item.quantity) {
          return new Response(
            JSON.stringify({ error: `Insufficient stock for ${product.name}` }),
            {
              status: 400,
              headers: { ...corsObj, "Content-Type": "application/json" },
            },
          );
        }
      } else {
        // Verify product stock availability (for non-variant items)
        const availableStock = (product.stock ?? 0) - (product.reserved ?? 0);
        if (availableStock < item.quantity) {
          return new Response(
            JSON.stringify({ error: `Insufficient stock for ${product.name}` }),
            {
              status: 400,
              headers: { ...corsObj, "Content-Type": "application/json" },
            },
          );
        }
      }

      subtotal += expectedPrice * item.quantity;
      validatedItems.push({
        ...item,
        product_name: product.name,
        size: variantSize,
        color: variantColor,
      });
    }

    let discount_amount = 0;
    let discount_code_id = null;

    // Apply discount code atomically using database function with row-level locking
    if (validatedData.discount_code) {
      const { data: discountResult, error: discountError } =
        await supabaseService.rpc("apply_discount_code", {
          p_code: validatedData.discount_code,
          p_order_amount: subtotal,
        });

      if (discountError) {
        // Discount error - continue without discount
      } else if (discountResult && discountResult.length > 0) {
        const result = discountResult[0];

        if (result.error_message) {
          return new Response(JSON.stringify({ error: result.error_message }), {
            status: 400,
            headers: { ...corsObj, "Content-Type": "application/json" },
          });
        } else {
          discount_amount = result.discount_amount;
          discount_code_id = result.discount_id;
        }
      }
    }

    // Shipping must come from an active database record; never silently guess.
    if (!validatedData.shipping_method_id) {
      return new Response(
        JSON.stringify({
          error: "Please select an available shipping method.",
        }),
        {
          status: 400,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    let shipping_cost: number;
    {
      const { data: shippingMethod } = await supabaseService
        .from("shipping_methods")
        .select("base_cost")
        .eq("id", validatedData.shipping_method_id)
        .eq("active", true)
        .single();

      if (!shippingMethod) {
        return new Response(
          JSON.stringify({
            error: "The selected shipping method is unavailable.",
          }),
          {
            status: 400,
            headers: { ...corsObj, "Content-Type": "application/json" },
          },
        );
      }
      shipping_cost = shippingMethod.base_cost;
    }

    const tax_rate = 0.08; // 8% tax rate
    const tax_amount = (subtotal - discount_amount) * tax_rate;
    const total_amount =
      subtotal - discount_amount + shipping_cost + tax_amount;

    // Generate order number
    const order_number = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    // Resolve a real auth user for guest orders to satisfy FK constraints.
    if (!userId && userEmail) {
      userId = await resolveGuestUserId(
        supabaseService,
        userEmail,
        shippingAddress.full_name,
      );
    }

    if (!userId) {
      return new Response(
        JSON.stringify({ error: "Unable to resolve customer identity." }),
        {
          status: 400,
          headers: { ...corsObj, "Content-Type": "application/json" },
        },
      );
    }

    // Reserve stock atomically before creating the order
    // Phase 7: reserve instead of deduct — prevents overselling and enables cancel/refund restoration
    for (const item of validatedItems) {
      let reserved = false;
      if (item.variant_id) {
        const { data: reserveResult } = await supabaseService.rpc(
          "reserve_variant_stock_safe",
          {
            p_variant_id: item.variant_id,
            p_quantity: item.quantity,
          },
        );
        reserved = reserveResult === true;
      } else {
        const { data: reserveResult } = await supabaseService.rpc(
          "reserve_product_stock_safe",
          {
            p_product_id: item.product_id,
            p_quantity: item.quantity,
          },
        );
        reserved = reserveResult === true;
      }

      if (reserved) {
        reservedItems.push({
          product_id: item.product_id,
          variant_id: item.variant_id,
          quantity: item.quantity,
        });
      } else {
        await releaseReservedStock();
        return new Response(
          JSON.stringify({ error: "Insufficient stock to complete order" }),
          {
            status: 409,
            headers: { ...corsObj, "Content-Type": "application/json" },
          },
        );
      }
    }

    // Create order in database
    const { data: orderData, error: orderError } = await supabaseService
      .from("orders")
      .insert({
        user_id: userId,
        order_number,
        subtotal,
        discount_amount,
        discount_code_id,
        shipping_cost,
        tax_amount,
        total_amount,
        status: "pending",
        payment_method: "cod",
        payment_status: "unpaid",
        shipping_address_line1: shippingAddress.address_line1,
        shipping_address_line2: shippingAddress.address_line2 || null,
        shipping_city: shippingAddress.city,
        shipping_state: shippingAddress.state,
        shipping_postal_code: shippingAddress.postal_code,
        shipping_country: shippingAddress.country,
        shipping_method_id: validatedData.shipping_method_id || null,
        notes:
          validatedData.delivery_notes ||
          (shippingAddress.phone ? `Phone: ${shippingAddress.phone}` : null),
      })
      .select()
      .single();

    if (orderError) {
      log.error("Order creation error", orderError);
      throw new Error("Unable to create order");
    }

    // Create order items
    const orderItems = validatedItems.map((item) => ({
      order_id: orderData.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      product_name: item.product_name,
      size: item.size,
      color: item.color,
    }));

    const { error: itemsError } = await supabaseService
      .from("order_items")
      .insert(orderItems);

    if (itemsError) {
      log.error("Order items error", itemsError);
      throw new Error("Unable to create order items");
    }

    // Clear cart only for authenticated checkouts.
    if (!isGuestCheckout && userId) {
      await supabaseService.from("cart_items").delete().eq("user_id", userId);
    }

    // Send order confirmation email
    try {
      await supabaseService.functions.invoke("send-order-confirmation", {
        headers: INTERNAL_FUNCTION_SECRET
          ? { "x-internal-secret": INTERNAL_FUNCTION_SECRET }
          : undefined,
        body: {
          type: "confirmation",
          order_id: orderData.id,
        },
      });
    } catch (emailError) {
      // Don't fail the checkout if email fails
    }

    // Send admin notification
    try {
      const { data: adminRoles } = await supabaseService
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      if (adminRoles && adminRoles.length > 0) {
        const userIds = adminRoles.map((r: { user_id: string }) => r.user_id);
        const { data: adminProfiles } = await supabaseService
          .from("profiles")
          .select("email")
          .in("id", userIds);

        if (adminProfiles && adminProfiles.length > 0) {
          await supabaseService.functions.invoke("send-order-confirmation", {
            headers: INTERNAL_FUNCTION_SECRET
              ? { "x-internal-secret": INTERNAL_FUNCTION_SECRET }
              : undefined,
            body: {
              type: "admin_order_notification",
              orderNumber: order_number,
              orderAmount: total_amount,
              customerEmail: shippingAddress.email || "Guest",
              adminEmails: adminProfiles
                .map((p: { email: string }) => p.email)
                .filter(Boolean),
            },
          });
        }
      }
    } catch (adminEmailError) {
      // Don't fail the checkout if admin email fails
    }

    return new Response(
      JSON.stringify({
        success: true,
        order_id: orderData.id,
        order_number,
        total_amount,
      }),
      {
        headers: { ...corsObj, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    // Release all reserved stock before returning error
    await releaseReservedStock();

    const errorId = crypto.randomUUID();
    log.error("Checkout error", error);

    return new Response(
      JSON.stringify({
        error: "Unable to process checkout. Please try again.",
        errorId,
      }),
      {
        status: 500,
        headers: {
          ...corsObj,
          "Content-Type": "application/json",
        },
      },
    );
  }
};

serve(
  withValidation(
    {
      allowedMethods: ["POST"],
      schema: CheckoutRequestSchema as any,
      requireAuth: false,
    },
    handler,
  ),
);
