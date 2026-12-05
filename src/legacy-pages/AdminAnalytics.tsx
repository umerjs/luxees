"use client";

import AdminLayout from "@/app/layouts/AdminLayout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/shared/ui/card";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  DollarSign,
  Package,
  Star,
  ArrowUp,
  ArrowDown,
  Activity,
  CreditCard,
} from "lucide-react";
import {
  format,
  subDays,
  addDays,
  eachDayOfInterval,
  startOfDay,
  endOfDay,
} from "date-fns";
import { Badge } from "@/shared/ui/badge";
import { DateRange } from "react-day-picker";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/shared/ui/calendar";
import { Button } from "@/shared/ui/button";
import { cn, formatCurrency } from "@/shared/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/ui/chart";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Line,
  LineChart,
  Pie,
  PieChart,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
type ProductWithCategory = {
  id: string;
  name: string;
  stock: number;
  categories?: { name?: string | null } | null;
  [key: string]: unknown;
};

type ReviewWithProduct = {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  products?: { name?: string | null } | null;
};

const AdminAnalytics = () => {
  const [date, setDate] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });

  // Fetch analytics data
  const {
    data: analytics,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-analytics", date],
    queryFn: async () => {
      const startDate = date?.from
        ? date.from.toISOString()
        : subDays(new Date(), 30).toISOString();

      const endDate = date?.to
        ? addDays(date.to, 1).toISOString()
        : new Date().toISOString();

      // Get orders data
      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .gte("created_at", startDate)
        .lt("created_at", endDate);

      if (ordersError) throw ordersError;

      if (orders && orders.length >= 5000) {
        console.warn(
          "Orders query may be truncated - consider adding server-side aggregation",
        );
      }

      // Get total customers
      const { count: totalCustomers, error: customersError } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      if (customersError) throw customersError;

      // Get products
      const { data: products, error: productsError } = await supabase
        .from("products")
        .select("*, categories(name)");

      if (productsError) throw productsError;

      if (products && products.length >= 5000) {
        console.warn("Products query may be truncated");
      }

      // Get top products from order items
      const { data: orderItems, error: itemsError } = await supabase
        .from("order_items")
        .select("product_name, quantity, price")
        .gte("created_at", startDate)
        .lt("created_at", endDate);

      if (itemsError) throw itemsError;

      if (orderItems && orderItems.length >= 5000) {
        console.warn("Order items query may be truncated");
      }

      // Calculate top products
      const productSales: Record<
        string,
        { quantity: number; revenue: number }
      > = {};
      orderItems?.forEach((item) => {
        if (!productSales[item.product_name]) {
          productSales[item.product_name] = { quantity: 0, revenue: 0 };
        }
        productSales[item.product_name].quantity += item.quantity;
        productSales[item.product_name].revenue += item.price * item.quantity;
      });

      const topProducts = Object.entries(productSales)
        .map(([name, data]) => ({ name, ...data }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      // Calculate revenue and orders by status
      const totalRevenue =
        orders?.reduce((sum, order) => sum + Number(order.total_amount), 0) ||
        0;
      const totalOrders = orders?.length || 0;
      const pendingOrders =
        orders?.filter((o) => o.status === "pending").length || 0;
      const completedOrders =
        orders?.filter((o) => o.status === "delivered").length || 0;
      const processingOrders =
        orders?.filter((o) => o.status === "processing").length || 0;
      const shippedOrders =
        orders?.filter((o) => o.status === "shipped").length || 0;
      const cancelledOrders =
        orders?.filter((o) => o.status === "cancelled").length || 0;
      const refundedOrders =
        orders?.filter((o) => o.status === "refunded").length || 0;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Revenue by day for chart
      const days = eachDayOfInterval({
        start: date?.from || subDays(new Date(), 30),
        end: date?.to || new Date(),
      });

      const revenueByDay = days.map((day) => {
        const dayStart = startOfDay(day);
        const dayEnd = addDays(dayStart, 1);
        const dayOrders =
          orders?.filter(
            (o) =>
              new Date(o.created_at) >= dayStart &&
              new Date(o.created_at) < dayEnd,
          ) || [];
        const revenue = dayOrders.reduce(
          (sum, o) => sum + Number(o.total_amount),
          0,
        );
        return {
          date: format(day, "MMM dd"),
          revenue,
          orders: dayOrders.length,
        };
      });

      // Order status distribution
      const orderStatusData = [
        { status: "Pending", count: pendingOrders, color: "#f59e0b" },
        { status: "Processing", count: processingOrders, color: "#3b82f6" },
        { status: "Shipped", count: shippedOrders, color: "#8b5cf6" },
        { status: "Delivered", count: completedOrders, color: "#10b981" },
        { status: "Cancelled", count: cancelledOrders, color: "#ef4444" },
        { status: "Refunded", count: refundedOrders, color: "#f97316" },
      ];

      // Category performance
      const categoryRevenue: Record<string, number> = {};
      orderItems?.forEach((item) => {
        const product = products?.find((p) => p.name === item.product_name);
        const category =
          (product as ProductWithCategory | undefined)?.categories?.name ||
          "Other";
        if (!categoryRevenue[category]) categoryRevenue[category] = 0;
        categoryRevenue[category] += item.price * item.quantity;
      });

      const categoryData = Object.entries(categoryRevenue)
        .map(([category, revenue]) => ({ category, revenue }))
        .sort((a, b) => b.revenue - a.revenue);

      // Calculate growth (compare to previous period)
      const periodDays = days.length;
      const currentStart = startOfDay(date?.from || subDays(new Date(), 30));
      const previousStart = subDays(currentStart, periodDays);
      const previousEnd = endOfDay(subDays(currentStart, 1));

      const { data: previousOrders } = await supabase
        .from("orders")
        .select("total_amount")
        .gte("created_at", previousStart.toISOString())
        .lt("created_at", previousEnd.toISOString());

      const previousRevenue =
        previousOrders?.reduce((sum, o) => sum + Number(o.total_amount), 0) ||
        0;
      const revenueGrowth =
        previousRevenue > 0
          ? ((totalRevenue - previousRevenue) / previousRevenue) * 100
          : 0;

      const previousOrderCount = previousOrders?.length || 0;
      const orderGrowth =
        previousOrderCount > 0
          ? ((totalOrders - previousOrderCount) / previousOrderCount) * 100
          : 0;

      // Low stock products
      const lowStockProducts = ((products || []) as ProductWithCategory[])
        .filter((p) => p.stock < 10)
        .map((p) => ({
          ...p,
          category: p.categories?.name || "Uncategorized",
        }))
        .slice(0, 5);

      // Get recent reviews
      const { data: recentReviews, error: reviewsError } = await supabase
        .from("reviews")
        .select(
          `
          *,
          products (name)
        `,
        )
        .order("created_at", { ascending: false })
        .limit(5);

      if (reviewsError) throw reviewsError;

      return {
        totalRevenue,
        totalOrders,
        totalCustomers,
        avgOrderValue,
        pendingOrders,
        completedOrders,
        processingOrders,
        shippedOrders,
        topProducts,
        lowStockProducts,
        recentReviews: (recentReviews || []) as ReviewWithProduct[],
        totalProducts: products?.length || 0,
        revenueByDay,
        orderStatusData,
        categoryData,
        revenueGrowth,
        orderGrowth,
      };
    },
  });

  return (
    <AdminLayout>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Analytics Overview
          </h1>

          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn(
                    "w-65 justify-start text-left font-normal bg-card",
                    !date && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date?.from ? (
                    date.to ? (
                      <>
                        {format(date.from, "LLL dd, y")} -{" "}
                        {format(date.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(date.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="range"
                  defaultMonth={date?.from}
                  selected={date}
                  onSelect={setDate}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Filters and Date Range - Integrated above */}

        {isError ? (
          <Card className="mb-8 border-red-500">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-destructive font-medium mb-4">
                Failed to load analytics data
              </p>
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        ) : (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="border-amber-500/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Revenue
                  </CardTitle>
                  <DollarSign className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(analytics?.totalRevenue || 0)}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {analytics?.revenueGrowth && analytics.revenueGrowth > 0 ? (
                      <>
                        <ArrowUp className="h-3 w-3 text-emerald-600" />
                        <span className="text-xs text-emerald-600 font-medium">
                          +{analytics.revenueGrowth.toFixed(1)}%
                        </span>
                      </>
                    ) : analytics?.revenueGrowth &&
                      analytics.revenueGrowth < 0 ? (
                      <>
                        <ArrowDown className="h-3 w-3 text-red-600" />
                        <span className="text-xs text-red-600 font-medium">
                          {analytics.revenueGrowth.toFixed(1)}%
                        </span>
                      </>
                    ) : null}
                    <span className="text-xs text-muted-foreground ml-1">
                      vs previous period
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Orders
                  </CardTitle>
                  <ShoppingBag className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {analytics?.totalOrders}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    {analytics?.orderGrowth && analytics.orderGrowth > 0 ? (
                      <>
                        <ArrowUp className="h-3 w-3 text-emerald-600" />
                        <span className="text-xs text-emerald-600 font-medium">
                          +{analytics.orderGrowth.toFixed(1)}%
                        </span>
                      </>
                    ) : analytics?.orderGrowth && analytics.orderGrowth < 0 ? (
                      <>
                        <ArrowDown className="h-3 w-3 text-red-600" />
                        <span className="text-xs text-red-600 font-medium">
                          {analytics.orderGrowth.toFixed(1)}%
                        </span>
                      </>
                    ) : null}
                    <span className="text-xs text-muted-foreground ml-1">
                      vs previous period
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Customers
                  </CardTitle>
                  <Users className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {analytics?.totalCustomers}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total registered
                  </p>
                </CardContent>
              </Card>

              <Card className="border-primary/20">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium">
                    Avg Order Value
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(analytics?.avgOrderValue || 0)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Per order
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Section */}
            <Tabs defaultValue="revenue" className="mb-8">
              <TabsList className="grid w-full grid-cols-3 max-w-md">
                <TabsTrigger value="revenue">Revenue</TabsTrigger>
                <TabsTrigger value="orders">Orders</TabsTrigger>
                <TabsTrigger value="categories">Categories</TabsTrigger>
              </TabsList>

              <TabsContent value="revenue" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue Over Time</CardTitle>
                    <CardDescription>
                      Daily revenue for selected period
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-75">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={analytics?.revenueByDay}>
                          <defs>
                            <linearGradient
                              id="colorRevenue"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="5%"
                                stopColor="#f59e0b"
                                stopOpacity={0.8}
                              />
                              <stop
                                offset="95%"
                                stopColor="#f59e0b"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            className="stroke-muted"
                          />
                          <XAxis dataKey="date" className="text-xs" />
                          <YAxis
                            className="text-xs"
                            tickFormatter={(value) =>
                              value >= 1000 ? `${(value / 1000).toFixed(0)}k` : `${value}`
                            }
                          />
                          <ChartTooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="rounded-lg border bg-background p-2 shadow-sm">
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="flex flex-col">
                                        <span className="text-[0.70rem] uppercase text-muted-foreground">
                                          Revenue
                                        </span>
                                        <span className="font-bold text-muted-foreground">
                                          {formatCurrency(
                                            payload[0].value as number,
                                          )}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#f59e0b"
                            fillOpacity={1}
                            fill="url(#colorRevenue)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="orders" className="mt-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Orders Over Time</CardTitle>
                      <CardDescription>Daily order count</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-75">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={analytics?.revenueByDay}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              className="stroke-muted"
                            />
                            <XAxis dataKey="date" className="text-xs" />
                            <YAxis className="text-xs" />
                            <ChartTooltip
                              content={({ active, payload }) => {
                                if (active && payload && payload.length) {
                                  return (
                                    <div className="rounded-lg border bg-background p-2 shadow-sm">
                                      <div className="grid grid-cols-2 gap-2">
                                        <div className="flex flex-col">
                                          <span className="text-[0.70rem] uppercase text-muted-foreground">
                                            Orders
                                          </span>
                                          <span className="font-bold text-muted-foreground">
                                            {payload[0].value}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                }
                                return null;
                              }}
                            />
                            <Bar
                              dataKey="orders"
                              fill="#3b82f6"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Order Status Distribution</CardTitle>
                      <CardDescription>Current order statuses</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="h-75">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={analytics?.orderStatusData}
                              cx="50%"
                              cy="50%"
                              labelLine={false}
                              label={({ payload, percent }) => {
                                const status =
                                  typeof payload === "object" &&
                                  payload !== null &&
                                  "status" in payload &&
                                  typeof payload.status === "string"
                                    ? payload.status
                                    : "Unknown";
                                const ratio =
                                  typeof percent === "number" ? percent : 0;
                                return `${status} ${(ratio * 100).toFixed(0)}%`;
                              }}
                              outerRadius={80}
                              fill="#8884d8"
                              dataKey="count"
                            >
                              {analytics?.orderStatusData.map(
                                (entry, index) => (
                                  <Cell
                                    key={`cell-${index}`}
                                    fill={entry.color}
                                  />
                                ),
                              )}
                            </Pie>
                            <ChartTooltip />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="categories" className="mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Category</CardTitle>
                    <CardDescription>Top performing categories</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="h-75">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={analytics?.categoryData}
                          layout="vertical"
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            className="stroke-muted"
                          />
                          <XAxis
                            type="number"
                            className="text-xs"
                            tickFormatter={(value) =>
                              value >= 1000 ? `${(value / 1000).toFixed(0)}k` : `${value}`
                            }
                          />
                          <YAxis
                            dataKey="category"
                            type="category"
                            className="text-xs"
                            width={100}
                          />
                          <ChartTooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="rounded-lg border bg-background p-2 shadow-sm">
                                    <div className="grid grid-cols-2 gap-2">
                                      <div className="flex flex-col">
                                        <span className="text-[0.70rem] uppercase text-muted-foreground">
                                          Revenue
                                        </span>
                                        <span className="font-bold text-muted-foreground">
                                          {formatCurrency(
                                            payload[0].value as number,
                                          )}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Bar
                            dataKey="revenue"
                            fill="#f59e0b"
                            radius={[0, 4, 4, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Top Products */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Products (Last 30 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analytics?.topProducts.map((product, index) => (
                      <div
                        key={product.name}
                        className="flex items-center justify-between pb-3 border-b last:border-0"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary font-bold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium">{product.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {product.quantity} sold
                            </p>
                          </div>
                        </div>
                        <p className="font-semibold">
                          {formatCurrency(product.revenue)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Low Stock Alert */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Low Stock Alert
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analytics?.lowStockProducts.map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between pb-3 border-b last:border-0"
                      >
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {product.category}
                          </p>
                        </div>
                        <Badge
                          variant={
                            product.stock === 0 ? "destructive" : "secondary"
                          }
                        >
                          {product.stock} left
                        </Badge>
                      </div>
                    ))}
                    {analytics?.lowStockProducts.length === 0 && (
                      <p className="text-center text-muted-foreground py-4">
                        All products have sufficient stock
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Reviews */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5" />
                  Recent Reviews
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {analytics?.recentReviews &&
                  analytics.recentReviews.length > 0 ? (
                    analytics.recentReviews.map((review) => (
                      <div
                        key={review.id}
                        className="pb-4 border-b last:border-0"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="font-medium">{review.products?.name}</p>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`h-4 w-4 ${
                                  i < review.rating
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-muted-foreground"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-muted-foreground mb-2">
                          {review.review_text || "No review text"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(review.created_at), "PPp")}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-muted-foreground py-4">
                      No reviews yet
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </AdminLayout>
  );
};

export default AdminAnalytics;
