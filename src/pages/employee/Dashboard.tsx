import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ClipboardList,
  Package,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useEmployeeDashboard } from "@/hooks/useEmployeeDashboard";
import { motion } from "framer-motion";

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const {
    todayOrdersCount,
    pendingOrdersCount,
    lowStockProducts,
    recentOrders,
    loading,
    getGreeting,
  } = useEmployeeDashboard();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  };

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-8">
          <Skeleton className="h-[400px] w-full rounded-2xl" />
          <Skeleton className="h-[400px] w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="p-4 md:p-8 max-w-7xl mx-auto space-y-8"
    >
      {/* Welcome */}
      <motion.div variants={item} className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-display font-bold tracking-tight text-slate-900 dark:text-white">
            <span className="text-indigo-600 dark:text-indigo-400">{getGreeting()}</span>,{" "}
            {user?.user_metadata?.full_name || user?.email?.split("@")[0]}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1.5 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            {format(new Date(), "EEEE, MMMM do, yyyy")}
          </p>
        </div>
        <Badge variant="outline" className="w-fit bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 rounded-full shadow-sm">
          System Online
        </Badge>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: "Today's Orders", value: todayOrdersCount, icon: TrendingUp, color: "indigo" },
          { label: "Pending", value: pendingOrdersCount, icon: ClipboardList, color: "amber" },
          { label: "Low Stock", value: lowStockProducts.length, icon: AlertTriangle, color: "rose", highlight: lowStockProducts.length > 0 },
          { label: "Products", value: "—", icon: Package, color: "slate" },
        ].map((stat, i) => (
          <Card key={i} className="border-none bg-white dark:bg-slate-900 shadow-sm shadow-slate-200 dark:shadow-none overflow-hidden group hover:shadow-md transition-all duration-300">
            <CardContent className="p-6 relative">
              <div className={`absolute top-0 right-0 w-24 h-24 bg-${stat.color}-500/5 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform duration-500`} />
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{stat.label}</p>
                  <p className={`text-4xl font-display font-bold mt-2 ${stat.highlight ? 'text-rose-600 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>
                    {stat.value}
                  </p>
                </div>
                <div className={`p-3 bg-${stat.color}-500/10 rounded-2xl group-hover:rotate-12 transition-transform duration-300`}>
                  <stat.icon className={`h-6 w-6 text-${stat.color}-600 dark:text-${stat.color}-400`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <motion.div variants={item}>
          <Card className="border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="pb-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex justify-between items-center">
                <CardTitle className="text-xl font-display font-bold">Recent Orders</CardTitle>
                <Link to="/employee/orders" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1 group">
                  View all
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {recentOrders.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentOrders.map((order) => (
                    <div
                      key={order.id}
                      className="group flex items-center justify-between p-5 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs text-slate-500">
                          #{order.order_number.slice(-4)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">{order.order_number}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {format(new Date(order.created_at), "MMM dd, h:mm a")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-5">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(order.total_amount)}</span>
                        <StatusBadge status={order.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                  <ClipboardList className="h-12 w-12 mb-3 opacity-20" />
                  <p className="text-sm font-medium">No recent orders found</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Low Stock Alerts */}
        <motion.div variants={item}>
          <Card className="border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="pb-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex justify-between items-center">
                <CardTitle className="text-xl font-display font-bold">Low Stock Alerts</CardTitle>
                <Link to="/employee/inventory" className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1 group">
                  Full Inventory
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {lowStockProducts.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lowStockProducts.map((product) => (
                    <div
                      key={product.id}
                      className="group flex items-center justify-between p-5 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${product.stock === 0 ? 'bg-rose-500/10 text-rose-600' : 'bg-amber-500/10 text-amber-600'}`}>
                          <Package className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-100">{product.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{product.category}</p>
                        </div>
                      </div>
                      <Badge
                        variant={product.stock === 0 ? "destructive" : "secondary"}
                        className={`font-bold px-3 py-1 rounded-full ${product.stock > 0 ? "bg-amber-100 text-amber-700 hover:bg-amber-100" : ""}`}
                      >
                        {product.stock === 0 ? "Out of Stock" : `${product.stock} left`}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
                    <TrendingUp className="h-8 w-8 text-emerald-500" />
                  </div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Inventory looks healthy</p>
                  <p className="text-xs text-slate-500 mt-1">All products are well stocked.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default EmployeeDashboard;
