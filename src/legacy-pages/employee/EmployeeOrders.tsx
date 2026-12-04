"use client";

import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";
import { Eye, Package, Search, Filter, ArrowUpDown } from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { format } from "date-fns";
import { formatCurrency } from "@/shared/lib/utils";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { useEmployeeOrders } from "@/features/employee/hooks/useEmployeeOrders";
import {
  getAllowedOrderTransitions,
  canTransitionOrder,
} from "@/features/admin/lib/orderStatus";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";

const STATUS_OPTIONS = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
] as const;

const EmployeeOrders = () => {
  const {
    filteredOrders,
    loading,
    search,
    setSearch,
    activeTab,
    setActiveTab,
    selectedOrder,
    setSelectedOrder,
    orderItems,
    loadingItems,
    viewOrder,
    updateOrderStatus,
    orders,
  } = useEmployeeOrders();

  const [pendingStatus, setPendingStatus] = useState<string>("");

  const allowedTransitions = selectedOrder
    ? getAllowedOrderTransitions(selectedOrder.status)
    : [];

  useEffect(() => {
    if (selectedOrder) {
      setPendingStatus(selectedOrder.status);
    }
  }, [selectedOrder]);

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-12 w-full max-w-md rounded-xl" />
        <Skeleton className="h-10 w-full max-w-2xl rounded-lg" />
        <Card className="border-border">
          <CardContent className="p-0">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton
                key={i}
                className="h-16 w-full border-b last:border-0"
              />
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">
            Orders
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage and track customer orders in real-time
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-fit gap-2 border-border rounded-xl"
        >
          <Filter className="h-4 w-4" />
          Filters
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center">
        <SearchInput
          placeholder="Search by order # or city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onClear={() => setSearch("")}
          containerClassName="max-w-md w-full"
          className="bg-background border-border rounded-xl shadow-sm"
        />
      </div>

      <Tabs
        defaultValue="all"
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-6"
      >
        <TabsList className="bg-secondary p-1 rounded-xl w-fit flex-wrap border border-border">
          <TabsTrigger
            value="all"
            className="rounded-lg px-4 py-2 data-[state=active]:bg-white dark:data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            All{" "}
            <Badge variant="secondary" className="ml-2 bg-secondary">
              {orders.length}
            </Badge>
          </TabsTrigger>
          {STATUS_OPTIONS.map((s) => (
            <TabsTrigger
              key={s}
              value={s}
              className="rounded-lg px-4 py-2 capitalize data-[state=active]:bg-white dark:data-[state=active]:bg-card data-[state=active]:shadow-sm"
            >
              {s}{" "}
              <Badge variant="secondary" className="ml-2 bg-secondary">
                {orders.filter((o) => o.status === s).length}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={activeTab} className="mt-0 outline-none">
          <Card className="border-border shadow-sm shadow-sm dark:shadow-none overflow-hidden rounded-2xl bg-background/50 backdrop-blur-sm">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50 dark:bg-card/50 border-border">
                      <TableHead className="font-bold text-muted-foreground uppercase text-[11px] tracking-wider px-6">
                        Order Number
                      </TableHead>
                      <TableHead className="font-bold text-muted-foreground uppercase text-[11px] tracking-wider">
                        Date
                      </TableHead>
                      <TableHead className="font-bold text-muted-foreground uppercase text-[11px] tracking-wider">
                        Status
                      </TableHead>
                      <TableHead className="font-bold text-muted-foreground uppercase text-[11px] tracking-wider">
                        Total Amount
                      </TableHead>
                      <TableHead className="font-bold text-muted-foreground uppercase text-[11px] tracking-wider">
                        Destination
                      </TableHead>
                      <TableHead className="text-right px-6 font-bold text-muted-foreground uppercase text-[11px] tracking-wider">
                        Action
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <AnimatePresence mode="popLayout">
                      {filteredOrders.length > 0 ? (
                        filteredOrders.map((order) => (
                          <motion.tr
                            key={order.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="group cursor-pointer hover:bg-white dark:hover:bg-card/80 transition-colors border-border"
                            onClick={() => viewOrder(order)}
                          >
                            <TableCell className="px-6">
                              <span className="font-bold text-foreground">
                                #{order.order_number}
                              </span>
                            </TableCell>
                            <TableCell className="text-muted-foreground font-medium">
                              {format(
                                new Date(order.created_at),
                                "MMM dd, yyyy",
                              )}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={order.status} />
                            </TableCell>
                            <TableCell className="font-bold text-foreground">
                              {formatCurrency(order.total_amount)}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              <span className="truncate block max-w-[150px]">
                                {order.shipping_city}, {order.shipping_state}
                              </span>
                            </TableCell>
                            <TableCell className="text-right px-6">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 rounded-lg text-muted-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </motion.tr>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="text-center py-20 bg-background/50"
                          >
                            <div className="flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
                              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                                <Package className="h-8 w-8 text-muted-foreground" />
                              </div>
                              <h3 className="text-lg font-bold text-foreground">
                                No orders found
                              </h3>
                              <p className="text-muted-foreground max-w-[250px] mx-auto mt-1">
                                We couldn&apos;t find any orders matching your
                                current filters.
                              </p>
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-6 rounded-xl border-border"
                                onClick={() => {
                                  setSearch("");
                                  setActiveTab("all");
                                }}
                              >
                                Clear All Filters
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </AnimatePresence>
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Order Detail Dialog */}
      <Dialog
        open={!!selectedOrder}
        onOpenChange={() => setSelectedOrder(null)}
      >
        <DialogContent className="max-w-xl p-0 overflow-hidden border-none rounded-3xl bg-background shadow-2xl">
          <DialogHeader className="p-6 bg-muted/50 border-b border-border dark:border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Package className="h-6 w-6 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-display font-bold">
                  Order Details
                </DialogTitle>
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">
                  {selectedOrder?.order_number}
                </p>
              </div>
              {selectedOrder && (
                <StatusBadge
                  status={selectedOrder.status}
                  className="ml-auto"
                />
              )}
            </div>
          </DialogHeader>

          <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh] custom-scrollbar">
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Order Date
                </p>
                <p className="font-bold text-foreground">
                  {selectedOrder &&
                    format(new Date(selectedOrder.created_at), "PPP")}
                </p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Total Value
                </p>
                <p className="font-display font-bold text-2xl text-emerald-600 dark:text-emerald-400">
                  {selectedOrder && formatCurrency(selectedOrder.total_amount)}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Delivery Address
                </p>
                <p className="text-sm font-medium text-foreground dark:text-muted-foreground">
                  {selectedOrder?.shipping_city},{" "}
                  {selectedOrder?.shipping_state}
                </p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Tracking Code
                </p>
                <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                  {selectedOrder?.tracking_number || "Awaiting Shipment"}
                </p>
              </div>
            </div>

            {selectedOrder?.notes && (
              <div className="bg-amber-50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-500/10 p-4 rounded-2xl">
                <p className="text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-1">
                  Customer Notes
                </p>
                <p className="text-sm text-amber-900 dark:text-amber-200 font-medium italic">
                  &ldquo;{selectedOrder.notes}&rdquo;
                </p>
              </div>
            )}

            {/* Update Status */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Management Action
              </p>
              <div className="flex gap-4">
                <Select
                  value={pendingStatus || selectedOrder?.status || ""}
                  onValueChange={setPendingStatus}
                >
                  <SelectTrigger className="flex-1 rounded-xl bg-muted dark:bg-card border-border">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border">
                    {selectedOrder && (
                      <SelectItem
                        key={selectedOrder.status}
                        value={selectedOrder.status}
                        disabled
                        className="capitalize py-2 rounded-lg opacity-60"
                      >
                        {selectedOrder.status} (current)
                      </SelectItem>
                    )}
                    {allowedTransitions.map((s) => (
                      <SelectItem
                        key={s}
                        value={s}
                        className="capitalize py-2 rounded-lg"
                      >
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  className="rounded-xl px-6 bg-primary text-primary-foreground border-primary dark:bg-white dark:text-foreground"
                  disabled={
                    !pendingStatus ||
                    pendingStatus === selectedOrder?.status ||
                    !canTransitionOrder(
                      selectedOrder?.status ?? "",
                      pendingStatus,
                    )
                  }
                  onClick={() => {
                    if (selectedOrder && pendingStatus) {
                      updateOrderStatus({
                        orderId: selectedOrder.id,
                        newStatus: pendingStatus,
                      });
                    }
                  }}
                >
                  Save Changes
                </Button>
              </div>
            </div>

            {/* Order Items */}
            <div className="space-y-4">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                Product Items
              </p>
              {loadingItems ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-2xl" />
                  ))}
                </div>
              ) : (
                <div className="space-y-3">
                  {orderItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center p-4 bg-muted dark:bg-card/30 border border-border dark:border-border rounded-2xl group hover:border-amber-500/30 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-card border border-border dark:border-border flex items-center justify-center">
                          <Package className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-bold text-foreground capitalize leading-tight">
                            {item.product_name}
                          </p>
                          <p className="text-xs font-bold text-amber-500 mt-0.5">
                            {[item.size, item.color]
                              .filter(Boolean)
                              .join(" • ") || "Standard"}{" "}
                            × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <p className="font-display font-bold text-foreground">
                        {formatCurrency(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmployeeOrders;
