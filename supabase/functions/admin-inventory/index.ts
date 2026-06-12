import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("admin-inventory");

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Verify admin auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role
    const { data: roles } = await supabaseClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("active", true);

    const isAdmin = roles?.some(
      (role: { role: string }) => role.role === "admin",
    );
    if (!isAdmin) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { productId, change, reason } = await req.json();

    if (!productId || typeof change !== "number" || !reason) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // Atomic stock update using SQL
    const { data: product, error: updateError } = await supabaseClient.rpc(
      "update_product_stock",
      {
        p_product_id: productId,
        p_change: change,
      },
    );

    if (updateError) {
      // Fallback: manual atomic update
      const { data: currentProduct } = await supabaseClient
        .from("products")
        .select("stock")
        .eq("id", productId)
        .single();

      if (!currentProduct) {
        return new Response(JSON.stringify({ error: "Product not found" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const newStock = Math.max(0, currentProduct.stock + change);

      const { error: fallbackError } = await supabaseClient
        .from("products")
        .update({ stock: newStock, updated_at: new Date().toISOString() })
        .eq("id", productId);

      if (fallbackError) throw fallbackError;
    }

    // Log adjustment in inventory_adjustments table
    await supabaseClient.from("inventory_adjustments").insert({
      product_id: productId,
      quantity_change: change,
      reason,
      admin_user_id: user.id,
    });

    // Check for low stock and trigger notification if needed
    const { data: updatedProduct } = await supabaseClient
      .from("products")
      .select("stock, name")
      .eq("id", productId)
      .single();

    if (
      updatedProduct &&
      updatedProduct.stock <= 20 &&
      updatedProduct.stock > 0
    ) {
      log.warn(
        `[Low Stock Alert] ${updatedProduct.name} - ${updatedProduct.stock} remaining`,
      );
      // Optional: trigger notification here
    }

    return new Response(
      JSON.stringify({ success: true, product: updatedProduct }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error) {
    log.error("Error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
