"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  AlertCircle,
  ChevronRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { formatCurrency } from "@/shared/lib/utils";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { useAdminDashboardStats } from "@/features/admin/hooks/useAdminDashboardStats";
import { motion } from "framer-motion";

const BASE_COLORS = [
  "#F59E0B",
  "#F97316",
  "#FB923C",
  "#FCD34D",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
  "#EF4444",
];

const AdminDashboard = () => {
  const router = useRouter();
  const navigate = (path: string) => router.push(path);
  const { data, isLoading, error } = useAdminDashboardStats();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 },
  };

  if (error) {
    return (
      <AdminLayout>
        <div className="container mx-auto px-4 py-8">
          <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 p-8 rounded-3xl text-center">
            <AlertCircle className="h-12 w-12 text-rose-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-rose-700 dark:text-rose-400">
              Failed to load dashboard
            </h2>
            <p className="text-rose-600 dark:text-rose-300 mt-2">
              There was an error fetching the latest statistics. Please try
              refreshing the page.
            </p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 py-8 lg:py-12 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <h1 className="text-3xl lg:text-4xl font-display font-black tracking-tight text-foreground">
              Enterprise{" "}
              <span className="text-amber-600 dark:text-amber-400">
                Insights
              </span>
            </h1>
            <p className="text-muted-foreground mt-2 font-medium">
              Monitoring your store&apos;s performance in real-time
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex gap-3"
          >
            <div className="px-4 py-2 bg-background border border-border rounded-2xl flex items-center gap-3 shadow-sm dark:shadow-none">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-bold text-foreground dark:text-muted-foreground">
                Live Analytics
              </span>
            </div>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {isLoading ? (
            Array(4)
              .fill(0)
              .map((_, i) => <Skeleton key={i} className="h-32 rounded-3xl" />)
          ) : (
            <>
              <StatCard
                title="Total Revenue"
                value={formatCurrency(data?.stats.revenue || 0)}
                icon={DollarSign}
                trend="+12.5%"
                trendUp={true}
                color="amber"
              />
              <StatCard
                title="Active Orders"
                value={data?.stats.totalOrders.toString() || "0"}
                icon={ShoppingCart}
                trend="+3.2%"
                trendUp={true}
                color="orange"
              />
              <StatCard
                title="Total Customers"
                value={data?.stats.totalUsers.toString() || "0"}
                icon={Users}
                trend="+5.4%"
                trendUp={true}
                color="emerald"
              />
              <StatCard
                title="Inventory Status"
                value={data?.stats.totalProducts.toString() || "0"}
                icon={Package}
                trend={
                  data?.stats.lowStockProducts
                    ? `${data.stats.lowStockProducts} Low`
                    : "Healthy"
                }
                trendUp={false}
                color="slate"
              />
            </>
          )}
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Revenue Chart */}
          <motion.div variants={item} className="lg:col-span-2">
            <Card className="border-none shadow-xl shadow-amber-500/5 bg-background overflow-hidden rounded-[2.5rem]">
              <CardHeader className="p-8 pb-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-2xl">
                      <TrendingUp className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-display font-bold">
                        Revenue Dynamics
                      </CardTitle>
                      <p className="text-sm text-muted-foreground font-medium">
                        Last 7 days performance
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-display font-black text-foreground">
                      {formatCurrency(data?.stats.todayRevenue || 0)}
                    </p>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest mt-1">
                      Today&apos;s Intake
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="h-100 w-full mt-4 min-w-75">
                  {isLoading ? (
                    <Skeleton className="h-full w-full rounded-2xl" />
                  ) : mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={data?.revenueData}>
                        <defs>
                          <linearGradient
                            id="colorRev"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="5%"
                              stopColor="#F59E0B"
                              stopOpacity={0.1}
                            />
                            <stop
                              offset="95%"
                              stopColor="#F59E0B"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#E2E8F0"
                          opacity={0.5}
                        />
                        <XAxis
                          dataKey="date"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#94A3B8",
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                          dy={10}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fill: "#94A3B8",
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                          tickFormatter={(value) =>
                            `₨${value >= 1000 ? (value / 1000).toFixed(0) + "k" : value}`
                          }
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#fff",
                            borderRadius: "16px",
                            border: "none",
                            boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                          }}
                          itemStyle={{ color: "#F59E0B", fontWeight: 700 }}
                        />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#F59E0B"
                          strokeWidth={4}
                          fillOpacity={1}
                          fill="url(#colorRev)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <Skeleton className="h-full w-full rounded-2xl opacity-0" />
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Category Pie Chart */}
          <motion.div variants={item}>
            <Card className="border-none shadow-xl shadow-orange-500/5 bg-background overflow-hidden h-full rounded-[2.5rem]">
              <CardHeader className="p-8 pb-0">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-orange-50 dark:bg-orange-500/10 rounded-2xl">
                    <Package className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-display font-bold">
                      Category Distribution
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-medium">
                      Inventory share by type
                    </p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8 flex flex-col items-center justify-center">
                <div className="h-75 w-full min-w-50">
                  {isLoading ? (
                    <Skeleton className="h-full w-full rounded-full" />
                  ) : mounted ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data?.categoryData}
                          innerRadius={80}
                          outerRadius={110}
                          paddingAngle={8}
                          dataKey="value"
                        >
                          {data?.categoryData.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={BASE_COLORS[index % BASE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full w-full" />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 w-full mt-6">
                  {data?.categoryData.map((cat, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor: BASE_COLORS[i % BASE_COLORS.length],
                        }}
                      />
                      <span className="text-xs font-bold text-muted-foreground dark:text-muted-foreground capitalize">
                        {cat.name}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Orders List */}
          <motion.div variants={item}>
            <Card className="border-none shadow-xl bg-background overflow-hidden rounded-[2.5rem]">
              <CardHeader className="p-8 border-b border-border dark:border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-50 dark:bg-amber-500/10 rounded-2xl">
                      <Clock className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-display font-bold">
                        Recent Pipeline
                      </CardTitle>
                      <p className="text-sm text-muted-foreground font-medium">
                        Latest customer activity
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate("/admin/orders")}
                    className="p-2 hover:bg-secondary dark:hover:bg-card rounded-xl transition-colors group"
                  >
                    <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:text-amber-600" />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  Array(5)
                    .fill(0)
                    .map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
                ) : (
                  <div className="divide-y divide-border dark:divide-border">
                    {data?.recentOrders.map((order) => (
                      <div
                        key={order.id}
                        className="p-6 flex items-center justify-between hover:bg-muted dark:hover:bg-card/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-amber-500/10 rounded-2xl flex items-center justify-center font-black text-amber-600 dark:text-amber-400">
                            {order.customer_name?.[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-foreground capitalize">
                              {order.customer_name}
                            </p>
                            <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                              {order.order_number}
                            </p>
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end gap-2">
                          <p className="font-display font-black text-foreground">
                            {formatCurrency(order.total_amount)}
                          </p>
                          <StatusBadge status={order.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Top Selling / Stock Alert List */}
          <motion.div variants={item}>
            <Card className="border-none shadow-xl shadow-rose-500/5 bg-background overflow-hidden rounded-[2.5rem]">
              <CardHeader className="p-8 border-b border-border dark:border-border">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-rose-50 dark:bg-rose-500/10 rounded-2xl">
                      <AlertCircle className="h-6 w-6 text-rose-600 dark:text-rose-400" />
                    </div>
                    <div>
                      <CardTitle className="text-xl font-display font-bold">
                        Priority Stock
                      </CardTitle>
                      <p className="text-sm text-muted-foreground font-medium">
                        Items requiring attention
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate("/admin/products")}
                    className="p-2 hover:bg-secondary dark:hover:bg-card rounded-xl transition-colors group"
                  >
                    <ChevronRight className="h-6 w-6 text-muted-foreground group-hover:text-rose-600" />
                  </button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  Array(5)
                    .fill(0)
                    .map((_, i) => <Skeleton key={i} className="h-20 w-full" />)
                ) : (
                  <div className="divide-y divide-border dark:divide-border">
                    {data?.lowStockProducts.map((product) => (
                      <div
                        key={product.id}
                        className="p-6 flex items-center justify-between hover:bg-muted dark:hover:bg-card/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black ${product.stock <= 5 ? "bg-rose-500/10 text-rose-600" : "bg-amber-500/10 text-amber-600"}`}
                          >
                            <Package className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="font-bold text-foreground line-clamp-1">
                              {product.name}
                            </p>
                            <p className="text-xs font-bold text-muted-foreground capitalize">
                              {product.category}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-display font-black text-foreground">
                            {formatCurrency(product.price)}
                          </p>
                          <p
                            className={`text-xs font-black uppercase mt-1 ${product.stock <= 5 ? "text-rose-600" : "text-amber-600"}`}
                          >
                            {product.stock} in stock
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AdminLayout>
  );
};

const colorVariants: Record<
  string,
  { bg: string; iconBg: string; icon: string; darkIcon: string }
> = {
  amber: {
    bg: "bg-amber-500/5",
    iconBg: "bg-amber-500/10",
    icon: "text-amber-600",
    darkIcon: "dark:text-amber-400",
  },
  orange: {
    bg: "bg-orange-500/5",
    iconBg: "bg-orange-500/10",
    icon: "text-orange-600",
    darkIcon: "dark:text-orange-400",
  },
  emerald: {
    bg: "bg-emerald-500/5",
    iconBg: "bg-emerald-500/10",
    icon: "text-emerald-600",
    darkIcon: "dark:text-emerald-400",
  },
  slate: {
    bg: "bg-border/5",
    iconBg: "bg-border/10",
    icon: "text-muted-foreground",
    darkIcon: "dark:text-slate-400",
  },
};

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  trend: string;
  trendUp: boolean;
  color: keyof typeof colorVariants;
}

const StatCard = ({
  title,
  value,
  icon: Icon,
  trend,
  trendUp,
  color,
}: StatCardProps) => {
  const v = colorVariants[color] || colorVariants.amber;
  return (
    <Card className="border-none bg-background shadow-sm dark:shadow-none overflow-hidden rounded-[2.5rem] group hover:scale-[1.02] transition-all duration-300">
      <CardContent className="p-8 relative">
        <div
          className={`absolute -right-4 -top-4 w-24 h-24 ${v.bg} rounded-full group-hover:scale-150 transition-transform duration-700`}
        />
        <div className="flex justify-between items-start relative z-10">
          <div
            className={`p-4 ${v.iconBg} rounded-3xl group-hover:rotate-12 transition-transform duration-500`}
          >
            <Icon className={`h-8 w-8 ${v.icon} ${v.darkIcon}`} />
          </div>
          <div
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider ${trendUp ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"}`}
          >
            {trendUp ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {trend}
          </div>
        </div>
        <div className="mt-8 relative z-10">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">
            {title}
          </p>
          <p className="text-4xl font-display font-black text-foreground mt-1.5 leading-none">
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default AdminDashboard;
