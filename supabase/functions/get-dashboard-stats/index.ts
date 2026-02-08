import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { corsHeaders } from "../_shared/cors.ts";
import { checkRateLimit, RATE_LIMITS, rateLimitExceededResponse, addRateLimitHeaders } from "../_shared/rateLimit.ts";

const RATE_LIMIT_CONFIG = RATE_LIMITS.AUTH_NORMAL; // 60 requests per minute

serve(async (req: Request) => {
    // Handle CORS
    if (req.method === "OPTIONS") {
        return new Response("ok", { headers: corsHeaders });
    }

    try {
        // 1. Authenticate user
        const authHeader = req.headers.get("Authorization");
        if (!authHeader) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...corsHeaders, "Content-Type": "application/json" }
            });
        }

        const supabaseClient = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_ANON_KEY") ?? "",
            { global: { headers: { Authorization: authHeader } } }
        );

        const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

        if (authError || !user) {
            return new Response(JSON.stringify({ error: "Unauthorized" }), {
                status: 401,
                headers: { ...corsHeaders, "Content-Type": "application/json" }
            });
        }

        // 2. Check Rate Limit
        const rateLimitResult = await checkRateLimit(user.id, "dashboard-stats", RATE_LIMIT_CONFIG);

        if (!rateLimitResult.allowed) {
            return rateLimitExceededResponse(rateLimitResult, corsHeaders);
        }

        const responseHeaders = addRateLimitHeaders(
            { ...corsHeaders, "Content-Type": "application/json" },
            rateLimitResult,
            RATE_LIMIT_CONFIG
        );

        // 3. Check if user is an employee (Authorization)
        // We check against user_roles table or metadata. Let's use service_role client for this check + data fetching
        const supabaseAdmin = createClient(
            Deno.env.get("SUPABASE_URL") ?? "",
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
        );

        const { data: roleData, error: roleError } = await supabaseAdmin
            .from("user_roles")
            .select("role")
            .eq("user_id", user.id)
            .single();

        const ALLOWED_ROLES = ["admin", "employee", "delivery", "warehouse", "support", "product_manager", "content_creator"];

        if (roleError || !roleData || !ALLOWED_ROLES.includes(roleData.role)) {
            return new Response(JSON.stringify({ error: "Access denied" }), {
                status: 403,
                headers: responseHeaders
            });
        }

        // 4. Fetch Dashboard Data (Parallel execution for speed)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayISO = today.toISOString();

        const [todayOrders, pendingOrders, lowStock, recentOrders] = await Promise.all([
            // Today's orders count
            supabaseAdmin
                .from("orders")
                .select("*", { count: "exact", head: true })
                .gte("created_at", todayISO),

            // Pending orders count
            supabaseAdmin
                .from("orders")
                .select("*", { count: "exact", head: true })
                .in("status", ["pending", "processing"]),

            // Low stock products
            supabaseAdmin
                .from("products")
                .select("id, name, stock, category")
                .lt("stock", 10)
                .order("stock", { ascending: true })
                .limit(8),

            // Recent orders
            supabaseAdmin
                .from("orders")
                .select("id, order_number, status, total_amount, created_at")
                .order("created_at", { ascending: false })
                .limit(5),
        ]);

        // Handle potential errors in fetching
        if (todayOrders.error) throw todayOrders.error;
        if (pendingOrders.error) throw pendingOrders.error;
        if (lowStock.error) throw lowStock.error;
        if (recentOrders.error) throw recentOrders.error;

        const result = {
            todayOrdersCount: todayOrders.count || 0,
            pendingOrdersCount: pendingOrders.count || 0,
            lowStockProducts: lowStock.data || [],
            recentOrders: recentOrders.data || []
        };

        return new Response(JSON.stringify(result), {
            headers: responseHeaders,
            status: 200,
        });

    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return new Response(JSON.stringify({ error: "Internal Server Error" }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 500,
        });
    }
});
