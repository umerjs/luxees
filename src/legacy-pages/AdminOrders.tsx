"use client";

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
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Skeleton } from "@/shared/ui/skeleton";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { OrderDetailsDialog } from "@/features/admin/components/OrderDetailsDialog";
import { useAdminOrderTracking } from "@/features/admin/hooks/useAdminOrderTracking";
import { useAuth } from "@/app/providers/AuthContext";
import type { DateRange } from "react-day-picker";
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
  Loader2,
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
import { useDebounce } from "use-debounce";
import {
  ORDERS_PER_PAGE,
  useAdminOrders,
  fetchAllAdminOrders,
  type AdminOrdersFilters,
} from "@/features/admin/hooks/useAdminOrders";
import {
  useAdminOrderActions,
  sendTransitionEmails,
} from "@/features/admin/hooks/useAdminOrderActions";
import { canTransitionOrder } from "@/features/admin/lib/orderStatus";
import { getDateRange } from "@/features/admin/lib/orderFilters";
import {
  buildOrdersCsv,
  downloadOrdersCsv,
  formatExportFilename,
} from "@/features/admin/lib/csv";

const AdminOrders = () => {
  const searchParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(
    () => searchParams?.get("search") || "",
  );
  const [searchQuery] = useDebounce(searchInput, 400);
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
  const [isExporting, setIsExporting] = useState(false);
  const { isAdmin } = useAuth();

  const { recentOrders } = useAdminOrderTracking(isAdmin);

  const dateFilter = getDateRange(date);
  const filters: AdminOrdersFilters = {
    status: statusFilter,
    search: searchQuery,
    date: dateFilter,
  };

  const {
    data: ordersData = { orders: [], totalCount: 0 },
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useAdminOrders(filters, ordersPage);

  const {
    transitioningIds,
    isBulkTransitioning,
    transitionOrder,
    bulkTransition,
  } = useAdminOrderActions();

  const filteredOrders = ordersData?.orders || [];
  const totalOrderCount = ordersData?.totalCount || 0;
  const totalPages = Math.max(1, Math.ceil(totalOrderCount / ORDERS_PER_PAGE));
  const hasActiveFilters =
    searchQuery !== "" || statusFilter !== "all" || !!dateFilter;

  // Clamp the page if filters shrank the result set below the current page.
  useEffect(() => {
    if (ordersPage > totalPages) {
      setOrdersPage(totalPages);
      setSelectedOrders([]);
    }
  }, [ordersPage, totalPages]);

  const clearSelection = () => setSelectedOrders([]);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setOrdersPage(1);
    clearSelection();
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setOrdersPage(1);
    clearSelection();
  };

  const handleDateChange = (range: DateRange | undefined) => {
    setDate(range);
    setOrdersPage(1);
    clearSelection();
  };

  const resetFilters = () => {
    setSearchInput("");
    setStatusFilter("all");
    setDate(undefined);
    setOrdersPage(1);
    clearSelection();
  };

  const changePage = (next: number) => {
    setOrdersPage(next);
    clearSelection();
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedOrders(checked ? filteredOrders.map((o) => o.id) : []);
  };

  const handleSelectOrder = (orderId: string, checked: boolean) => {
    setSelectedOrders((prev) =>
      checked ? [...prev, orderId] : prev.filter((id) => id !== orderId),
    );
  };

  const handleQuickStatus = async (orderId: string, newStatus: string) => {
    const order = filteredOrders.find((o) => o.id === orderId);
    if (!order) return;

    try {
      const result = await transitionOrder(orderId, newStatus, order.status);

      if (!result.success) {
        toast.error(
          `Could not mark ${order.order_number} as ${newStatus}: ${
            result.error_message ?? "unknown error"
          }`,
        );
        return;
      }

      toast.success(`Order ${order.order_number} updated to ${newStatus}`);

      // Email AFTER the transition committed; a failure must not affect the order.
      const tracking = result.tracking_number ?? undefined;
      const emailResult = await sendTransitionEmails(
        [orderId],
        newStatus,
        tracking ? { [orderId]: tracking } : undefined,
      );
      if (emailResult.failed > 0) {
        toast.error(`Status updated, but the customer email failed`);
      }

      refetch();
    } catch (err) {
      logger.error("Quick transition failed", err, {
        orderId,
        newStatus,
        rpc: "admin_transition_order_status",
      });
      toast.error("Failed to update order");
    }
  };

  const selectedOrderStatuses = new Set(
    filteredOrders
      .filter((o) => selectedOrders.includes(o.id))
      .map((o) => o.status),
  );
  const canBulkTransitionTo = (target: string) =>
    selectedOrderStatuses.size > 0 &&
    [...selectedOrderStatuses].every((status) =>
      canTransitionOrder(status, target),
    );

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedOrders.length === 0 || isBulkTransitioning) return;

    try {
      const results = await bulkTransition(selectedOrders, newStatus);
      const successful = results.filter((r) => r.success);
      const failed = results.filter((r) => !r.success);
      const successfulIds = successful.map((r) => r.order_id);

      if (failed.length > 0) {
        logger.error("Bulk transition partial failure", undefined, {
          newStatus,
          rpc: "admin_bulk_transition_orders",
          failures: failed.map((f) => ({
            orderId: f.order_id,
            message: f.error_message,
          })),
        });
      }

      // Email AFTER the transitions committed; a failure must not affect the orders.
      if (newStatus === "shipped" || newStatus === "delivered") {
        const trackingByOrderId: Record<string, string> = {};
        successful.forEach((r) => {
          if (r.tracking_number) {
            trackingByOrderId[r.order_id] = r.tracking_number;
          }
        });
        const emailResult = await sendTransitionEmails(
          successfulIds,
          newStatus,
          trackingByOrderId,
        );
        if (emailResult.failed > 0) {
          toast.error(
            `Updated ${successfulIds.length} order(s), but ${emailResult.failed} email(s) failed`,
          );
        }
      }

      if (failed.length === 0) {
        toast.success(
          `Updated ${successfulIds.length} order(s) to ${newStatus}`,
        );
      } else if (successfulIds.length === 0) {
        toast.error(
          `No orders updated: ${failed[0].error_message ?? "unknown error"}`,
        );
      } else {
        toast.error(
          `Updated ${successfulIds.length} of ${selectedOrders.length} orders; ${failed.length} failed`,
        );
      }

      clearSelection();
      refetch();
    } catch (err) {
      logger.error("Bulk transition failed", err, {
        newStatus,
        orderIds: selectedOrders,
        rpc: "admin_bulk_transition_orders",
      });
      toast.error("Failed to update orders");
    }
  };

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const allOrders = await fetchAllAdminOrders(filters);
      if (allOrders.length === 0) {
        toast.info("No orders match the current filters to export.");
        return;
      }
      downloadOrdersCsv(buildOrdersCsv(allOrders), formatExportFilename());
      toast.success(`Exported ${allOrders.length} orders`);
    } catch (err) {
      logger.error("CSV export failed", err, {
        filters,
        source: "AdminOrders CSV export",
      });
      toast.error("Failed to export orders");
    } finally {
      setIsExporting(false);
    }
  };

  const pageStart =
    totalOrderCount === 0
      ? 0
      : Math.min((ordersPage - 1) * ORDERS_PER_PAGE + 1, totalOrderCount);
  const pageEnd = Math.min(ordersPage * ORDERS_PER_PAGE, totalOrderCount);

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
                      href="/admin"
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
              onClick={handleExport}
              disabled={isExporting}
              aria-label="Export orders as CSV"
              className="rounded-2xl border-border bg-background shadow-sm gap-2"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              Export CSV
            </Button>
          </motion.div>
        </div>

        {/* Search and Filters */}
        <Card className="border-none shadow-sm dark:shadow-none bg-background rounded-[2.5rem] overflow-hidden">
          <CardContent className="p-8">
            <div className="flex flex-col lg:flex-row gap-6 items-center justify-between">
              <div className="flex flex-col md:flex-row flex-1 gap-4 w-full">
                <SearchInput
                  placeholder="Search by order #, email, or name..."
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  onClear={() => handleSearchChange("")}
                  aria-label="Search orders"
                  containerClassName="flex-1 md:max-w-md"
                  className="bg-muted dark:bg-card border-none h-14 rounded-2xl px-6 font-medium shadow-inner text-foreground placeholder:text-muted-foreground"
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
                      onSelect={handleDateChange}
                      numberOfMonths={2}
                      className="p-4"
                    />
                  </PopoverContent>
                </Popover>

                <LuxurySelect
                  value={statusFilter}
                  onValueChange={handleStatusChange}
                  aria-label="Filter by status"
                  options={[
                    { value: "all", label: "Every State" },
                    { value: "pending", label: "Pending" },
                    { value: "processing", label: "Processing" },
                    { value: "shipped", label: "Shipped" },
                    { value: "delivered", label: "Delivered" },
                    { value: "cancelled", label: "Cancelled" },
                  ]}
                  width="max-w-[140px]"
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
                      {selectedOrders.length} Selected on this Page
                    </span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold h-10 shadow-lg shadow-amber-500/20"
                          disabled={isBulkTransitioning}
                          aria-label="Bulk actions"
                        >
                          {isBulkTransitioning ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <ChevronDown className="ml-2 h-4 w-4" />
                          )}
                          {isBulkTransitioning ? "Working..." : "Bulk Action"}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="rounded-xl border-border"
                      >
                        <DropdownMenuItem
                          className="py-2"
                          disabled={!canBulkTransitionTo("processing")}
                          onSelect={(e) => {
                            e.preventDefault();
                            void handleBulkStatusChange("processing");
                          }}
                        >
                          Record Processing
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          disabled={!canBulkTransitionTo("shipped")}
                          onSelect={(e) => {
                            e.preventDefault();
                            void handleBulkStatusChange("shipped");
                          }}
                        >
                          Initiate Dispatch
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2"
                          disabled={!canBulkTransitionTo("delivered")}
                          onSelect={(e) => {
                            e.preventDefault();
                            void handleBulkStatusChange("delivered");
                          }}
                        >
                          Confirm Delivery
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="py-2 text-rose-500"
                          disabled={!canBulkTransitionTo("cancelled")}
                          onSelect={(e) => {
                            e.preventDefault();
                            void handleBulkStatusChange("cancelled");
                          }}
                        >
                          Void Orders
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={clearSelection}
                      className="h-10 w-10 text-muted-foreground hover:text-rose-500"
                      aria-label="Clear order selection"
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
        <Card className="border-none shadow-sm dark:shadow-none bg-background rounded-[2.5rem] overflow-hidden">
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
                {hasActiveFilters
                  ? "No Matching Segments"
                  : "Order Archive Empty"}
              </h3>
              <p className="text-muted-foreground max-w-sm font-medium">
                {hasActiveFilters
                  ? "We couldn't find any segments matching your current filtering parameters."
                  : "New orders will be displayed here as customers initiate purchase cycles."}
              </p>
              <Button
                variant="outline"
                className="mt-8 rounded-2xl border-border px-8 h-12 font-bold"
                onClick={resetFilters}
              >
                Reset Filter Parameters
              </Button>
            </div>
          ) : (
            <div
              className={cn(
                "overflow-x-auto transition-opacity",
                isFetching && "opacity-60",
              )}
            >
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
                        aria-label="Select all orders on this page"
                      />
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Order ID
                    </th>
                    <th className="text-left py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                      Merchant/Client
                    </th>
                    <th className="py-6 px-4 font-black text-[10px] uppercase tracking-[0.2em] text-muted-foreground text-center">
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
                    {filteredOrders.map((order) => {
                      const isTransitioning = transitioningIds.has(order.id);
                      return (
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
                              aria-label={`Select order ${order.order_number}`}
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
                                {order.full_name?.[0]?.toUpperCase() || "G"}
                              </div>
                              <div>
                                <p className="font-bold text-foreground capitalize text-sm">
                                  {order.full_name || "Guest Segment"}
                                </p>
                                <p className="text-[11px] font-bold text-muted-foreground">
                                  {order.email || "No contact info"}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-6 px-4 text-center">
                            <Badge
                              variant="outline"
                              className="rounded-lg font-black text-[10px] px-2 py-0.5 border-border text-muted-foreground"
                            >
                              {order.items_count} SKU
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
                              {format(
                                new Date(order.created_at),
                                "MMM dd, yyyy",
                              )}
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
                                aria-label={`View details for order ${order.order_number}`}
                              >
                                <Eye className="h-5 w-5" />
                              </Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    disabled={isTransitioning}
                                    className="h-10 w-10 text-muted-foreground hover:text-foreground dark:hover:text-white rounded-xl transition-all cursor-pointer"
                                    aria-label={`Actions for order ${order.order_number}`}
                                  >
                                    {isTransitioning ? (
                                      <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                      <MoreVertical className="h-5 w-5" />
                                    )}
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent
                                  align="end"
                                  className="rounded-xl border-border min-w-45 z-100"
                                >
                                  <DropdownMenuItem
                                    className="py-2.5 cursor-pointer"
                                    onSelect={() => {
                                      setSelectedOrderId(order.id);
                                      setOrderDialogOpen(true);
                                    }}
                                  >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Details
                                  </DropdownMenuItem>
                                  {canTransitionOrder(
                                    order.status,
                                    "processing",
                                  ) && (
                                    <DropdownMenuItem
                                      className="py-2.5 cursor-pointer"
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        void handleQuickStatus(
                                          order.id,
                                          "processing",
                                        );
                                      }}
                                    >
                                      <Package className="mr-2 h-4 w-4" />
                                      Mark Processing
                                    </DropdownMenuItem>
                                  )}
                                  {canTransitionOrder(
                                    order.status,
                                    "shipped",
                                  ) && (
                                    <DropdownMenuItem
                                      className="py-2.5 cursor-pointer"
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        void handleQuickStatus(
                                          order.id,
                                          "shipped",
                                        );
                                      }}
                                    >
                                      <ArrowUpDown className="mr-2 h-4 w-4" />
                                      Mark Shipped
                                    </DropdownMenuItem>
                                  )}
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
                                  {canTransitionOrder(
                                    order.status,
                                    "delivered",
                                  ) && (
                                    <DropdownMenuItem
                                      className="py-2.5 cursor-pointer"
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        void handleQuickStatus(
                                          order.id,
                                          "delivered",
                                        );
                                      }}
                                    >
                                      <CheckSquare className="mr-2 h-4 w-4" />
                                      Mark Delivered
                                    </DropdownMenuItem>
                                  )}
                                  {canTransitionOrder(
                                    order.status,
                                    "cancelled",
                                  ) && (
                                    <DropdownMenuItem
                                      className="py-2.5 cursor-pointer text-rose-500 focus:text-rose-500"
                                      onSelect={(e) => {
                                        e.preventDefault();
                                        void handleQuickStatus(
                                          order.id,
                                          "cancelled",
                                        );
                                      }}
                                    >
                                      <Square className="mr-2 h-4 w-4" />
                                      Cancel Order
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {totalOrderCount > 0 && (
          <div className="flex items-center justify-between mt-6 flex-col sm:flex-row gap-4">
            <p className="text-sm text-muted-foreground">
              Showing {pageStart}–{pageEnd} of {totalOrderCount} / Page{" "}
              {ordersPage} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={ordersPage <= 1 || isBulkTransitioning}
                onClick={() => changePage(Math.max(1, ordersPage - 1))}
                aria-label="Previous page"
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={ordersPage >= totalPages || isBulkTransitioning}
                onClick={() => changePage(Math.min(totalPages, ordersPage + 1))}
                aria-label="Next page"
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
