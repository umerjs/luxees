import { serve } from "std/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit, RATE_LIMITS, rateLimitExceededResponse, addRateLimitHeaders } from "../_shared/rateLimit.ts";
import { withValidation } from "../_shared/withValidation.ts";

const RATE_LIMIT_CONFIG = RATE_LIMITS.AUTH_NORMAL;

const handler = async (req: Request, _validatedData: null, corsHeaders: Headers) => {
    const authHeader = req.headers.get("Authorization")!;
    const supabaseClient = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_ANON_KEY") ?? "",
        { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();

    if (authError || !user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" }
        });
    }

    const rateLimitResult = await checkRateLimit(user.id, "dashboard-stats", RATE_LIMIT_CONFIG);
    if (!rateLimitResult.allowed) {
        return rateLimitExceededResponse(rateLimitResult, Object.fromEntries(corsHeaders));
    }
    const responseHeaders = addRateLimitHeaders(
        { ...Object.fromEntries(corsHeaders), "Content-Type": "application/json" },
        rateLimitResult,
        RATE_LIMIT_CONFIG
    );

    const supabaseAdmin = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Verify Admin Role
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

    // --- Optimized Data Fetching ---
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayISO = today.toISOString();

    // 1. Get raw orders to compute total revenue and avg securely on server
    // We only need the total_amount and created_at columns to keep payload small.
    const { data: allOrders, error: ordersError } = await supabaseAdmin
        .from("orders")
        .select("total_amount, created_at, status");

    if (ordersError) throw ordersError;

    const validOrders = allOrders || [];
    const totalOrders = validOrders.length;
    let totalRevenue = 0;
    let todayRevenue = 0;
    let todayOrdersCount = 0;

    validOrders.forEach(o => {
        totalRevenue += o.total_amount || 0;
        if (new Date(o.created_at) >= today) {
            todayRevenue += o.total_amount || 0;
            todayOrdersCount++;
        }
    });

    const avgOrderValue = totalOrders > 0 ? (totalRevenue / totalOrders) : 0;

    // 2. Parallel Fast Aggregations
    const [
        totalProductsRes,
        totalUsersRes,
        lowStockRes,
        pendingOrdersRes,
        recentOrdersRes,
        topProductsRes,
        categoryProductsRes,
        newCustomersRes
    ] = await Promise.all([
        supabaseAdmin.from("products").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
        supabaseAdmin.from("products").select("*", { count: "exact", head: true }).lte("stock", 10),
        supabaseAdmin.from("orders").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabaseAdmin.from("orders").select("id, order_number, total_amount, status, created_at, user_id").order("created_at", { ascending: false }).limit(5),
        supabaseAdmin.from("products").select("id, name, stock, price, category, is_featured").order("stock", { ascending: true }).limit(5),
        supabaseAdmin.from("products").select("category"),
        supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", todayISO)
    ]);

    // 3. Resolve Customer Names for Recent Orders
    let recentOrders: any[] = [];
    if (recentOrdersRes.data && recentOrdersRes.data.length > 0) {
        const userIds = [...new Set(recentOrdersRes.data.map(o => o.user_id))];
        const { data: profiles } = await supabaseAdmin
            .from("profiles")
            .select("id, full_name")
            .in("id", userIds);

        recentOrders = recentOrdersRes.data.map(order => ({
            id: order.id,
            order_number: order.order_number,
            total_amount: order.total_amount,
            status: order.status,
            created_at: order.created_at,
            customer_name: profiles?.find(p => p.id === order.user_id)?.full_name || "Guest"
        }));
    }

    // 4. Compute Formatted Categories
    const categoryCounts = (categoryProductsRes.data || []).reduce((acc: any, p: any) => {
        const catName = p.category || "Uncategorized";
        acc[catName] = (acc[catName] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));

    // 5. Compute Revenue Chart Data (Last 7 Days)
    const revenueData = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        const nextDate = new Date(date);
        nextDate.setDate(nextDate.getDate() + 1);

        const dayOrders = validOrders.filter(o => {
            const orderDate = new Date(o.created_at);
            return orderDate >= date && orderDate < nextDate;
        });

        // Use a simple formatted date string to avoid heavy date-fns in edge runtime
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const formattedDate = `${monthNames[date.getMonth()]} ${String(date.getDate()).padStart(2, '0')}`;

        revenueData.push({
            date: formattedDate,
            revenue: dayOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0),
            orders: dayOrders.length,
        });
    }

    const payload = {
        stats: {
            totalProducts: totalProductsRes.count || 0,
            totalOrders,
            totalUsers: totalUsersRes.count || 0,
            revenue: totalRevenue,
            pendingOrders: pendingOrdersRes.count || 0,
            lowStockProducts: lowStockRes.count || 0,
            todayOrders: todayOrdersCount,
            todayRevenue,
            newCustomers: newCustomersRes.count || 0,
            avgOrderValue,
        },
        recentOrders,
        topProducts: topProductsRes.data || [],
        categoryData,
        revenueData
    };

    return new Response(JSON.stringify(payload), {
        headers: responseHeaders,
        status: 200,
    });
};

serve(withValidation({
    allowedMethods: ["GET", "POST"], // dashboard is safe as a GET but requires auth header
    requireAuth: true
}, handler));
