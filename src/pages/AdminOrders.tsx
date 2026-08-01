import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { SearchInput } from "@/shared/ui/SearchInput";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Link } from "react-router-dom";
import AdminLayout from "@/app/layouts/AdminLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { Skeleton } from "@/shared/ui/skeleton";
import { format } from "date-fns";
import { useState } from "react";
import { OrderDetailsDialog } from "@/features/admin/components/OrderDetailsDialog";
import { useAdminOrderTracking } from "@/features/admin/hooks/useAdminOrderTracking";
import { useAuth } from "@/app/providers/AuthContext";
import { DateRange } from "react-day-picker";
import {
  Calendar as CalendarIcon,
  Package,
  Eye,
  CheckSquare,
  Square,
  ArrowUpDown,
  Download,
  MoreVertical,
  Truck,
  ChevronDown,
} from "lucide-react";
import { cn, formatCurrency } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";
import { Calendar } from "@/shared/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { toast } from "sonner";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/shared/ui/badge";
import { DeliveryAssignmentDialog } from "@/features/admin/components/DeliveryAssignmentDialog";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";
import { sendOrderStatusEmail } from "@/shared/lib/orderEmails";
import type { Database } from "@/shared/lib/supabase/types";

const AdminOrders = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [date, setDate] = useState<DateRange | undefined>(undefined);
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignOrderId, setAssignOrderId] = useState<string | null>(null);
  const [assignOrderNumber, setAssignOrderNumber] = useState<string | null>(
    null,
  );
  const [ordersPage, setOrdersPage] = useState(1);
  const ORDERS_PER_PAGE = 50;
  const { isAdmin } = useAuth();

  const { recentOrders } = useAdminOrderTracking(isAdmin);

  const {
    data: ordersData = { orders: [], totalCount: 0 },
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      "admin-orders",
      {
        status: statusFilter,
        search: searchQuery,
        date: date?.from
          ? {
              from: date.from.toISOString(),
              to: date.to?.toISOString() ?? null,
            }
          : null,
        page: ordersPage,
      },
    ],
    queryFn: async () => {
      let query = supabase.from("orders").select("*", { count: "exact" });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }
      if (date?.from) {
        query = query.gte("created_at", date.from.toISOString());
        if (date.to) {
          query = query.lte("created_at", date.to.toISOString());
        }
      }

      if (searchQuery) {
        const sanitized = searchQuery
          .replace(/[%_]/g, "\\$&")
          .replace(/[,()]/g, " ");

        const { data: matchingProfiles } = await supabase
          .from("profiles")
          .select("id")
          .or(`email.ilike.%${sanitized}%,full_name.ilike.%${sanitized}%`)
          .limit(100);

        const profileIds =
          matchingProfiles?.map((p) => p.id).filter(Boolean) || [];

        const conditions = [`order_number.ilike.%${sanitized}%`];
        if (profileIds.length > 0) {
          conditions.push(`user_id.in.(${profileIds.join(",")})`);
        }

        query = query.or(conditions.join(","));
      }

      query = query
        .order("created_at", { ascending: false })
        .range(
          (ordersPage - 1) * ORDERS_PER_PAGE,
          ordersPage * ORDERS_PER_PAGE - 1,
        );

      const { data: ordersData, error: ordersError, count } = await query;

      if (ordersError) throw ordersError;

      const userIds = [...new Set(ordersData.map((o) => o.user_id))];
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, email, full_name")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      const orderIds = ordersData.map((o) => o.id);
      const { data: itemsData, error: itemsError } = await supabase
        .from("order_items")
        .select("order_id")
        .in("order_id", orderIds)
        .limit(500);

      if (itemsError) throw itemsError;

      const itemsCounts = itemsData.reduce(
        (acc, item) => {
          acc[item.order_id] = (acc[item.order_id] || 0) + 1;
          return acc;
        },
        {} as Record<string, number>,
      );

      return {
        orders: ordersData.map((order) => ({
          ...order,
          profile: profilesData.find((p) => p.id === order.user_id),
          itemsCount: itemsCounts[order.id] || 0,
        })),
        totalCount: count ?? 0,
      };
    },
  });

  const filteredOrders = ordersData?.orders || [];
  const totalOrderCount = ordersData?.totalCount || 0;

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedOrders(filteredOrders.map((o) => o.id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOrder = (orderId: string, checked: boolean) => {
    if (checked) {
      setSelectedOrders((prev) => [...prev, orderId]);
    } else {
      setSelectedOrders((prev) => prev.filter((id) => id !== orderId));
    }
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    try {
      // Validate state transitions for each order
      const invalidTransitions: string[] = [];
      for (const orderId of selectedOrders) {
        const order = filteredOrders.find((o) => o.id === orderId);
        if (order) {
          const currentStatus = order.status;
          // Prevent invalid transitions
          if (
            currentStatus === "delivered" &&
            ["pending", "processing", "shipped"].includes(newStatus)
          ) {
            invalidTransitions.push(order.order_number);
          }
          if (currentStatus === "cancelled" && newStatus !== "cancelled") {
            invalidTransitions.push(order.order_number);
          }
        }
      }

      if (invalidTransitions.length > 0) {
        toast.error(
          `Invalid status transition for orders: ${invalidTransitions.join(", ")}`,
        );
        return;
      }

      let orderIdsToUpdate = selectedOrders;

      // Phase 2: run inventory adjustment first; only update statuses that succeed
      if (newStatus === "shipped" || newStatus === "cancelled") {
        const rpc =
          newStatus === "shipped" ? "ship_order_stock" : "cancel_order_stock";
        const results = await Promise.all(
          selectedOrders.map(async (orderId: string) => {
            const { data, error } = await supabase.rpc(rpc, {
              p_order_id: orderId,
            });
            const order = filteredOrders.find((o) => o.id === orderId);
            return {
              orderId,
              label: order?.order_number ?? orderId,
              ok: !error && !!data?.[0]?.success,
              message: error?.message || data?.[0]?.error_message || undefined,
            };
          }),
        );

        const failed = results.filter((r) => !r.ok);
        orderIdsToUpdate = results.filter((r) => r.ok).map((r) => r.orderId);

        if (failed.length > 0) {
          logger.error("Bulk stock adjustment failures", {
            rpc,
            failures: failed.map((f) => ({
              order: f.label,
              message: f.message,
            })),
          });
          toast.error(
            `Stock update failed for: ${failed
              .map((f) => `${f.label} (${f.message ?? "unknown error"})`)
              .join(", ")}`,
          );
          if (orderIdsToUpdate.length === 0) return;
        }
      }

      const trackingByOrderId: Record<string, string> = {};

      if (newStatus === "shipped") {
        // Phase 5: bulk shipping mirrors the single-order dialog, which
        // auto-generates a tracking number when one isn't already set — so
        // every bulk-shipped order ends up with tracking attached.
        await Promise.all(
          orderIdsToUpdate.map(async (orderId: string) => {
            const order = filteredOrders.find((o) => o.id === orderId);
            const rowUpdate: Database["public"]["Tables"]["orders"]["Update"] =
              {
                status: "shipped",
                shipped_at: new Date().toISOString(),
              };
            const tracking =
              order?.tracking_number ??
              `LUX-TR-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
            trackingByOrderId[orderId] = tracking;
            if (!order?.tracking_number) rowUpdate.tracking_number = tracking;
            const { error } = await supabase
              .from("orders")
              .update(rowUpdate)
              .eq("id", orderId);
            if (error) throw error;
          }),
        );
      } else {
        const updateData: Database["public"]["Tables"]["orders"]["Update"] = {
          status: newStatus,
        };
        if (newStatus === "delivered")
          updateData.delivered_at = new Date().toISOString();

        const { error } = await supabase
          .from("orders")
          .update(updateData)
          .in("id", orderIdsToUpdate);

        if (error) throw error;
      }

      const failedCount = selectedOrders.length - orderIdsToUpdate.length;
      if (failedCount > 0) {
        toast.error(
          `Updated ${orderIdsToUpdate.length} of ${selectedOrders.length} orders to ${newStatus}; ${failedCount} failed on stock update`,
        );
      } else {
        toast.success(
          `Updated ${orderIdsToUpdate.length} orders to ${newStatus}`,
        );
      }
      setSelectedOrders([]);
      refetch();

      // Trigger email notifications for shipped/delivered transitions
      if (newStatus === "shipped" || newStatus === "delivered") {
        const results = await Promise.allSettled(
          orderIdsToUpdate.map((orderId: string) =>
            sendOrderStatusEmail(
              orderId,
              newStatus,
              newStatus === "shipped" ? trackingByOrderId[orderId] : undefined,
            ),
          ),
        );
        const failures = results.filter(
          (result) =>
            result.status === "rejected" ||
            (result.status === "fulfilled" && !!result.value.error),
        ).length;
        if (failures > 0) {
          logger.error("Bulk email failures", { count: failures });
          toast.error(
            `Updated ${orderIdsToUpdate.length} orders, but ${failures} email(s) failed`,
          );
        }
      }
    } catch (error) {
      logger.error("Error updating orders", error);
      toast.error("Failed to update orders");
    }
  };

  const handleQuickStatus = async (
    orderId: string,
    newStatus: string,
    trackingNumber?: string,
  ) => {
    try {
      // Phase 2: run inventory adjustment first; only update status on success
      if (newStatus === "shipped" || newStatus === "cancelled") {
        const rpc =
          newStatus === "shipped" ? "ship_order_stock" : "cancel_order_stock";
        const { data, error } = await supabase.rpc(rpc, {
          p_order_id: orderId,
        });
        if (error) throw error;
        if (!data?.[0]?.success) {
          const message = data?.[0]?.error_message ?? "Unknown error";
          logger.error("Stock RPC failed", { rpc, orderId, message });
          toast.error(`Stock update failed: ${message}`);
          return;
        }
      }

      let trackingForEmail = trackingNumber;
      const updateData: Database["public"]["Tables"]["orders"]["Update"] = {
        status: newStatus,
      };
      if (newStatus === "shipped") {
        updateData.shipped_at = new Date().toISOString();
        // Phase 5: auto-generate a tracking number when none is set, matching
        // the OrderDetailsDialog so shipped orders always carry tracking.
        if (!trackingForEmail) {
          trackingForEmail = `LUX-TR-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
          updateData.tracking_number = trackingForEmail;
        }
      }
      if (newStatus === "delivered")
        updateData.delivered_at = new Date().toISOString();

      const { error } = await supabase
        .from("orders")
        .update(updateData)
        .eq("id", orderId);

      if (error) throw error;

      toast.success(`Order updated to ${newStatus}`);

      // Trigger email notification
      const emailResult = await sendOrderStatusEmail(
        orderId,
        newStatus,
        trackingForEmail,
      );

      if (emailResult.error) {
        logger.error("Email send error", emailResult.error);
        toast.error(`Status updated, but email failed: ${emailResult.error}`);
      } else if (emailResult.sent && emailResult.skipped) {
        toast.success("Status updated", {
          description:
            "Customer has disabled email notifications for this update.",
        });
      } else if (emailResult.sent) {
        toast.success("Email notification sent");
      }

      refetch();
    } catch (error) {
      logger.error("Error updating order", error);
      toast.error("Failed to update order");
    }
  };

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 py-8 lg:py-12 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
          >
            <Breadcrumb className="mb-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link
                      to="/admin"
                      className="font-bold text-muted-foreground hover:text-amber-600 transition-colors"
                    >
                      Admin Console
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage className="font-bold text-foreground">
                    Order Vault
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="text-4xl font-display font-black tracking-tight text-foreground">
              Revenue{" "}
              <span className="text-amber-600 dark:text-amber-400">
                Pipeline
              </span>
            </h1>
            <p className="text-muted-foreground mt-2 font-medium">
              Managing fulfillment and customer satisfaction across{" "}
              {totalOrderCount} records
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex gap-3"
          >
            <Button
              variant="outline"
              className="rounded-2xl border-border bg-background shadow-sm gap-2"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </motion.div>
        </div>

        {/* Search and Filters */}
        <Card className="border-none shadow-xl shadow-sm dark:shadow-none bg-background rounded-[2.5rem] overflow-hidden">
          <CardContent className="p-8">
            <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
              <div className="flex flex-col md:flex-row flex-1 gap-4 w-full">
                <SearchInput
                  placeholder="Search by order #, email, or name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onClear={() => setSearchQuery("")}
                  containerClassName="flex-1 md:max-w-md"
                  className="bg-muted dark:bg-card border-none h-14 rounded-2xl px-6 font-medium shadow-inner"
                />

                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "h-14 px-6 rounded-2xl bg-muted dark:bg-card border-none justify-start text-left font-bold shadow-inner",
                        !date && "text-muted-foreground",
                      )}
                    >
                      <CalendarIcon className="mr-3 h-5 w-5 text-amber-500" />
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
                        <span>Filtering by Date Range</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-auto p-0 border-none shadow-2xl rounded-3xl overflow-hidden"
                    align="start"
                  >
                    <Calendar
                      mode="range"
                      defaultMonth={date?.from}
                      selected={date}
                      onSelect={setDate}
                      numberOfMonths={2}
                      className="p-4"
                    />
                  </PopoverContent>
                </Popover>

                <LuxurySelect
                  value={statusFilter}
                  onValueChange={setStatusFilter}
                  options={[
                    { value: "all", label: "Every State" },
                    { value: "pending", label: "Pending" },
                    { value: "processing", label: "Processing" },
                    { value: "shipped", label: "Shipped" },
                    { value: "delivered", label: "Delivered" },
                    { value: "cancelled", label: "Cancelled" },
                  ]}
                  width="min-w-[180px]"
                />
              </div>

              <AnimatePresence>
                {selectedOrders.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-3 bg-amber-50 dark:bg-amber-500/10 p-3 rounded-2xl border border-amber-100 dark:border-amber-500/20"
                  >
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400 px-2 uppercase tracking-widest">
                      {selectedOrders.length} Active Segments
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold h-10 shadow-lg shadow-amber-500/20">
                          Bulk Action <ChevronDown className="ml-2 h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="rounded-xl border-border"
                      >
                        <DropdownMenuItem
                          className="py-2"
                          onClick={() => handleBulkStatusChange("processing")}
                        >
                          Record Processing
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          onClick={() => handleBulkStatusChange("shipped")}
                        >
                          Initiate Dispatch
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          onClick={() => handleBulkStatusChange("delivered")}
                        >
                          Confirm Delivery
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2 text-rose-500"
                          onClick={() => handleBulkStatusChange("cancelled")}
                        >
                          Void Orders
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelectedOrders([])}
                      className="h-10 w-10 text-muted-foreground hover:text-rose-500"
                    >
                      <Square className="h-5 w-5" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </CardContent>
        </Card>

        {/* Orders Table */}
        <Card className="border-none shadow-xl shadow-sm dark:shadow-none bg-background rounded-[2.5rem] overflow-hidden">
          {isError ? (
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-destructive font-medium mb-4">
                Failed to load orders
              </p>
              <Button variant="outline" onClick={() => refetch()}>
                Retry
              </Button>
            </CardContent>
          ) : isLoading ? (
            <div className="p-12 space-y-6">
              <Skeleton className="h-16 w-full rounded-2xl" />
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-20 w-full rounded-2xl" />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center">
              <div className="w-24 h-24 bg-muted dark:bg-card rounded-3xl flex items-center justify-center mb-6">
                <Package className="h-12 w-12 text-muted-foreground dark:text-muted-foreground" />
              </div>
              <h3 className="text-2xl font-display font-black text-foreground mb-2">
                Order Archive Empty
              </h3>
              <p className="text-muted-foreground max-w-sm font-medium">
                {searchQuery || statusFilter !== "all"
                  ? "We couldn't find any segments matching your current filtering parameters."
                  : "New orders will be displayed here as customers initiate purchase cycles."}
              </p>
              <Button
                variant="outline"
                className="mt-8 rounded-2xl border-border px-8 h-12 font-bold"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setDate(undefined);
                }}
              >
                Reset Filter Parameters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50 dark:bg-card/50 border-b border-border dark:border-border">
                    <th className="w-16 py-6 px-8">
                      <Checkbox
                        checked={
                          filteredOrders.length > 0 &&
                          selectedOrders.length === filteredOrders.length
                        }
                        onCheckedChange={(checked) =>
                          handleSelectAll(!!checked)
                        }
                      />
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Order ID
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Merchant/Client
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground text-center">
                      SKU Qty
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Net Value
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Status
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Timestamp
                    </th>
                    <th className="text-right py-6 px-8 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Operations
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border dark:divide-border">
                  <AnimatePresence mode="popLayout">
                    {filteredOrders.map((order) => (
                      <motion.tr
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={order.id}
                        className={cn(
                          "group transition-all duration-300 hover:bg-muted/80 dark:hover:bg-card/30",
                          selectedOrders.includes(order.id) &&
                            "bg-amber-50/30 dark:bg-amber-500/5",
                        )}
                      >
                        <td className="py-6 px-8">
                          <Checkbox
                            checked={selectedOrders.includes(order.id)}
                            onCheckedChange={(checked) =>
                              handleSelectOrder(order.id, !!checked)
                            }
                          />
                        </td>
                        <td className="py-6 px-4">
                          <p className="font-display font-black text-foreground tracking-widest">
                            {order.order_number}
                          </p>
                        </td>
                        <td className="py-6 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-amber-500/10 rounded-xl flex items-center justify-center font-black text-amber-600">
                              {order.profile?.full_name?.[0]?.toUpperCase() ||
                                "G"}
                            </div>
                            <div>
                              <p className="font-bold text-foreground capitalize text-sm">
                                {order.profile?.full_name || "Guest Segment"}
                              </p>
                              <p className="text-[11px] font-bold text-muted-foreground">
                                {order.profile?.email || "No contact info"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-6 px-4 text-center">
                          <Badge
                            variant="outline"
                            className="rounded-lg font-black text-[10px] px-2 py-0.5 border-border text-muted-foreground"
                          >
                            {order.itemsCount} SKU
                          </Badge>
                        </td>
                        <td className="py-6 px-4">
                          <p className="font-display font-black text-foreground">
                            {formatCurrency(order.total_amount)}
                          </p>
                          <p
                            className={cn(
                              "text-[10px] font-bold uppercase tracking-widest",
                              order.payment_status === "paid" &&
                                "text-emerald-600 dark:text-emerald-400",
                              order.payment_status === "refunded" &&
                                "text-orange-600 dark:text-orange-400",
                              order.payment_status === "failed" &&
                                "text-rose-600 dark:text-rose-400",
                              (order.payment_status === "unpaid" ||
                                !order.payment_status) &&
                                "text-amber-600 dark:text-amber-400",
                            )}
                          >
                            {order.payment_status === "paid"
                              ? "Paid"
                              : order.payment_status === "refunded"
                                ? "Refunded"
                                : order.payment_status === "failed"
                                  ? "Payment Failed"
                                  : "Unpaid"}
                            {" · "}
                            {order.payment_method === "stripe"
                              ? "Stripe"
                              : order.payment_method === "cod"
                                ? "COD"
                                : "—"}
                          </p>
                        </td>
                        <td className="py-6 px-4">
                          <StatusBadge status={order.status} />
                        </td>
                        <td className="py-6 px-4">
                          <p className="text-sm font-bold text-foreground dark:text-muted-foreground">
                            {format(new Date(order.created_at), "MMM dd, yyyy")}
                          </p>
                          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                            {format(new Date(order.created_at), "HH:mm")}
                          </p>
                        </td>
                        <td className="py-6 px-8 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-card rounded-xl transition-all"
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                setOrderDialogOpen(true);
                              }}
                            >
                              <Eye className="h-5 w-5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-10 w-10 text-muted-foreground hover:text-foreground dark:hover:text-white rounded-xl transition-all cursor-pointer"
                                >
                                  <MoreVertical className="h-5 w-5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="rounded-xl border-border min-w-[180px] z-[100]"
                              >
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer"
                                  onClick={() => {
                                    setSelectedOrderId(order.id);
                                    setOrderDialogOpen(true);
                                  }}
                                >
                                  <Eye className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer"
                                  onClick={() =>
                                    handleBulkStatusChange("processing").then(
                                      () => setSelectedOrders([]),
                                    )
                                  }
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    handleQuickStatus(order.id, "processing");
                                  }}
                                >
                                  <Package className="mr-2 h-4 w-4" />
                                  Mark Processing
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    handleQuickStatus(
                                      order.id,
                                      "shipped",
                                      order.tracking_number || undefined,
                                    );
                                  }}
                                >
                                  <ArrowUpDown className="mr-2 h-4 w-4" />
                                  Mark Shipped
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    setAssignOrderId(order.id);
                                    setAssignOrderNumber(order.order_number);
                                    setAssignDialogOpen(true);
                                  }}
                                >
                                  <Truck className="mr-2 h-4 w-4" />
                                  Assign Delivery
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    handleQuickStatus(order.id, "delivered");
                                  }}
                                >
                                  <CheckSquare className="mr-2 h-4 w-4" />
                                  Mark Delivered
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="py-2.5 cursor-pointer text-rose-500 focus:text-rose-500"
                                  onSelect={(e) => {
                                    e.preventDefault();
                                    handleQuickStatus(order.id, "cancelled");
                                  }}
                                >
                                  <Square className="mr-2 h-4 w-4" />
                                  Cancel Order
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {totalOrderCount > ORDERS_PER_PAGE && (
          <div className="flex items-center justify-between mt-6">
            <p className="text-sm text-muted-foreground">
              Showing{" "}
              {Math.min(
                (ordersPage - 1) * ORDERS_PER_PAGE + 1,
                totalOrderCount,
              )}
              -{Math.min(ordersPage * ORDERS_PER_PAGE, totalOrderCount)} of{" "}
              {totalOrderCount}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={ordersPage <= 1}
                onClick={() => setOrdersPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={ordersPage * ORDERS_PER_PAGE >= totalOrderCount}
                onClick={() => setOrdersPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        <OrderDetailsDialog
          orderId={selectedOrderId}
          open={orderDialogOpen}
          onOpenChange={setOrderDialogOpen}
        />

        <DeliveryAssignmentDialog
          orderId={assignOrderId}
          orderNumber={assignOrderNumber}
          open={assignDialogOpen}
          onOpenChange={setAssignDialogOpen}
          onAssigned={() => refetch()}
        />
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;
