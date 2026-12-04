import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { Skeleton } from "@/shared/ui/skeleton";
import { Badge } from "@/shared/ui/badge";
import { Separator } from "@/shared/ui/separator";
import { format } from "date-fns";
import {
  Package,
  MapPin,
  CreditCard,
  Send,
  Truck,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/shared/ui/StatusBadge";
import { formatCurrency } from "@/shared/lib/utils";
import { sendOrderStatusEmail } from "@/shared/lib/orderEmails";
import { useAdminOrderActions } from "@/features/admin/hooks/useAdminOrderActions";
import {
  getAllowedOrderTransitions,
  canTransitionOrder,
} from "@/features/admin/lib/orderStatus";
import type { LucideIcon } from "lucide-react";

const STATUS_OPTIONS: Record<string, { icon: LucideIcon; label: string }> = {
  processing: { icon: Package, label: "Processing Stage" },
  shipped: { icon: Truck, label: "Out for Delivery (Notify)" },
  out_for_delivery: { icon: Truck, label: "Out for Delivery" },
  delivered: { icon: CheckCircle, label: "Secure Arrival (Notify)" },
  cancelled: { icon: XCircle, label: "Abort / Cancelled" },
};

interface OrderDetailsDialogProps {
  orderId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const OrderDetailsDialog = ({
  orderId,
  open,
  onOpenChange,
}: OrderDetailsDialogProps) => {
  const queryClient = useQueryClient();
  const { transitionOrder } = useAdminOrderActions();
  const [newStatus, setNewStatus] = useState<string>("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [isSending, setIsSending] = useState(false);

  interface OrderRow {
    id: string;
    user_id: string;
    order_number: string;
    status: string;
    total_amount: number;
    subtotal: number | null;
    shipping_cost: number | null;
    tax_amount: number | null;
    discount_amount: number | null;
    shipping_address_line1: string;
    shipping_address_line2: string | null;
    shipping_city: string;
    shipping_state: string;
    shipping_postal_code: string;
    shipping_country: string;
    tracking_number: string | null;
    notes: string | null;
    created_at: string;
    shipped_at: string | null;
    delivered_at: string | null;
  }

  interface OrderItemRow {
    id: string;
    order_id: string;
    product_id: string | null;
    product_name: string;
    quantity: number;
    price: number;
    size: string | null;
    color: string | null;
  }

  interface ProfileRow {
    id: string;
    full_name: string | null;
    email: string;
  }

  const { data: orderDetails, isLoading } = useQuery({
    queryKey: ["order-details", orderId],
    queryFn: async () => {
      if (!orderId) return null;

      const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", orderId)
        .single();

      if (orderError) throw orderError;

      const typedOrder = order as OrderRow;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", typedOrder.user_id)
        .maybeSingle();

      if (profileError) throw profileError;

      const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", orderId);

      if (itemsError) throw itemsError;

      return {
        order: typedOrder,
        profile: (profile as ProfileRow | null) ?? {
          id: typedOrder.user_id,
          full_name: "Guest Customer",
          email: "N/A",
        },
        items: items as OrderItemRow[],
      };
    },
    enabled: !!orderId && open,
  });

  // Preserve an existing tracking number when shipping; otherwise leave it
  // blank so the server generates one.
  useEffect(() => {
    if (newStatus === "shipped" && orderDetails) {
      setTrackingNumber(orderDetails.order.tracking_number ?? "");
    }
  }, [newStatus, orderDetails]);

  const allowedTransitions = orderDetails
    ? getAllowedOrderTransitions(orderDetails.order.status)
    : [];

  const handleUpdateOrderStatus = async () => {
    if (!orderId || !newStatus || !orderDetails) return;

    const currentStatus = orderDetails.order.status;
    if (!canTransitionOrder(currentStatus, newStatus)) return;

    setIsSending(true);

    try {
      // Commit through the canonical RPC so inventory, status timestamps and
      // tracking generation happen in one atomic server-side transaction.
      const result = await transitionOrder(
        orderId,
        newStatus,
        currentStatus,
        newStatus === "shipped" ? trackingNumber || undefined : undefined,
      );

      if (!result.success) {
        toast.error("Transition failed", {
          description: result.error_message ?? "Failed to update order status.",
        });
        return;
      }

      // Send email notification using the resolved tracking number
      const emailType =
        newStatus === "shipped"
          ? "shipped"
          : newStatus === "delivered"
            ? "delivered"
            : null;

      if (emailType) {
        const emailResult = await sendOrderStatusEmail(
          orderId,
          emailType,
          result.tracking_number ?? undefined,
          trackingUrl || undefined,
        );

        if (emailResult.error) {
          logger.error("Email send error", emailResult.error);
          toast.error("Status updated — email failed", {
            description: `Order status updated to ${newStatus}, but email notification failed: ${emailResult.error}`,
          });
        } else if (emailResult.skipped) {
          toast("Status updated", {
            description: `Order status updated to ${newStatus}. Customer has disabled email notifications for this update.`,
          });
        } else {
          toast("Success", {
            description: `Order marked as ${newStatus} and customer notified via email.`,
          });
        }
      } else {
        toast("Status updated", {
          description: `Order status updated to ${newStatus}.`,
        });
      }

      // Reset form
      setNewStatus("");
      setTrackingNumber("");
      setTrackingUrl("");

      // Refresh data
      queryClient.invalidateQueries({ queryKey: ["order-details", orderId] });
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch (error) {
      logger.error("Update error", error);
      toast.error("Error", {
        description:
          error instanceof Error
            ? error.message
            : "Failed to update order status.",
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Order Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-6 p-6">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
            <Skeleton className="h-40 w-full rounded-2xl" />
          </div>
        ) : orderDetails ? (
          <div className="space-y-8 p-6 overflow-y-auto max-h-[80vh] custom-scrollbar">
            {/* Order Overview */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-muted/50 p-6 rounded-3xl border border-border dark:border-border">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20">
                  <Package className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    Order Reference
                  </p>
                  <p className="text-xl font-display font-black text-foreground leading-tight">
                    {orderDetails.order.order_number}
                  </p>
                  <p className="text-xs font-medium text-muted-foreground mt-0.5">
                    Placed on{" "}
                    {format(
                      new Date(orderDetails.order.created_at),
                      "PPP 'at' p",
                    )}
                  </p>
                </div>
              </div>
              <StatusBadge
                status={orderDetails.order.status}
                className="scale-110"
              />
            </div>

            {/* Order Items */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 px-1">
                <Package className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Order Inventory
                </h3>
              </div>
              <div className="grid gap-3">
                {orderDetails.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center p-4 bg-background border border-border dark:border-border rounded-2xl group hover:border-amber-500/30 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-muted dark:bg-card flex items-center justify-center text-muted-foreground font-bold text-xs">
                        {item.quantity}x
                      </div>
                      <div>
                        <p className="font-bold text-foreground dark:text-muted-foreground">
                          {item.product_name}
                        </p>
                        {(item.color || item.size) && (
                          <div className="flex gap-2 mt-0.5">
                            {item.color && (
                              <Badge
                                variant="outline"
                                className="text-[9px] uppercase font-bold py-0"
                              >
                                {item.color}
                              </Badge>
                            )}
                            {item.size && (
                              <Badge
                                variant="outline"
                                className="text-[9px] uppercase font-bold py-0"
                              >
                                {item.size}
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <p className="font-display font-bold text-foreground">
                      {formatCurrency(Number(item.price || 0))}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Shipping Address */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <MapPin className="h-5 w-5 text-rose-500" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                    Shipping Logistics
                  </h3>
                </div>
                <div className="p-6 bg-muted/50 dark:bg-card/30 border border-border dark:border-border rounded-3xl space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-card shadow-sm border border-border dark:border-border flex items-center justify-center font-bold text-xs text-amber-600">
                      {orderDetails.profile?.full_name?.[0] || "C"}
                    </div>
                    <p className="font-bold text-foreground">
                      {orderDetails.profile?.full_name || "Guest Customer"}
                    </p>
                  </div>
                  <div className="space-y-1 pl-11 text-sm text-muted-foreground dark:text-muted-foreground font-medium">
                    <p>{orderDetails.order.shipping_address_line1}</p>
                    {orderDetails.order.shipping_address_line2 && (
                      <p>{orderDetails.order.shipping_address_line2}</p>
                    )}
                    <p>
                      {orderDetails.order.shipping_city},{" "}
                      {orderDetails.order.shipping_state}{" "}
                      {orderDetails.order.shipping_postal_code}
                    </p>
                    <p className="flex items-center gap-1.5 mt-2 text-amber-600 dark:text-amber-400 font-bold uppercase text-[10px] tracking-widest">
                      <Truck className="h-3 w-3" />
                      {orderDetails.order.shipping_country}
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Summary */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <CreditCard className="h-5 w-5 text-emerald-500" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                    Financial Statement
                  </h3>
                </div>
                <div className="p-6 bg-primary dark:bg-card text-white rounded-3xl shadow-xl dark:shadow-none space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      <span>Subtotal</span>
                      <span>
                        {formatCurrency(
                          Number(orderDetails.order.subtotal || 0),
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      <span>Shipping Fee</span>
                      <span>
                        {formatCurrency(
                          Number(orderDetails.order.shipping_cost || 0),
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs font-bold text-muted-foreground uppercase tracking-widest">
                      <span>Service Tax</span>
                      <span>
                        {formatCurrency(
                          Number(orderDetails.order.tax_amount || 0),
                        )}
                      </span>
                    </div>
                    {(orderDetails.order.discount_amount || 0) > 0 && (
                      <div className="flex justify-between text-xs font-bold text-emerald-400 uppercase tracking-widest">
                        <span>Rebate / Discount</span>
                        <span>
                          -
                          {formatCurrency(
                            Number(orderDetails.order.discount_amount || 0),
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="pt-4 border-t border-white/10 flex justify-between items-end">
                    <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">
                      Total Payable
                    </span>
                    <span className="text-3xl font-display font-black leading-none">
                      {formatCurrency(
                        Number(orderDetails.order.total_amount || 0),
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tracking & Notes */}
            <div className="grid md:grid-cols-2 gap-8">
              {orderDetails.order.tracking_number && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground px-1">
                    Tracking Information
                  </h3>
                  <div className="p-4 bg-amber-50/50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-500/10 rounded-2xl">
                    <p className="text-sm font-mono font-bold text-amber-700 dark:text-amber-300">
                      {orderDetails.order.tracking_number}
                    </p>
                    {orderDetails.order.shipped_at && (
                      <p className="text-[10px] font-bold text-amber-500/70 mt-1 uppercase tracking-wider">
                        Dispatched:{" "}
                        {format(new Date(orderDetails.order.shipped_at), "PPP")}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {orderDetails.order.notes && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground px-1">
                    Internal Review
                  </h3>
                  <div className="p-4 bg-amber-50/50 dark:bg-amber-500/5 border border-amber-100 dark:border-amber-500/10 rounded-2xl italic text-sm text-amber-700 dark:text-amber-300">
                    &ldquo;{orderDetails.order.notes}&rdquo;
                  </div>
                </div>
              )}
            </div>

            {/* Admin Actions */}
            <div className="p-8 bg-primary text-primary-foreground dark:bg-card border border-amber-500/20 rounded-4xl shadow-2xl shadow-amber-500/10 mt-4 overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-700" />

              <div className="flex items-center gap-4 mb-8 relative z-10">
                <div className="p-3 bg-amber-500/20 rounded-2xl">
                  <Send className="h-6 w-6 text-amber-400" />
                </div>
                <div>
                  <h3 className="text-lg font-display font-bold text-white leading-tight">
                    State Management
                  </h3>
                  <p className="text-xs font-bold text-amber-400 uppercase tracking-widest mt-0.5">
                    Control order lifecycle
                  </p>
                </div>
              </div>

              <div className="grid gap-6 relative z-10">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label
                      htmlFor="status-select"
                      className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1"
                    >
                      Lifecycle Stage
                    </Label>
                    <Select value={newStatus} onValueChange={setNewStatus}>
                      <SelectTrigger
                        id="status-select"
                        className="h-12 rounded-xl bg-white/5 border-white/10 text-white"
                      >
                        <SelectValue placeholder="Transition to..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border-border bg-primary text-primary-foreground">
                        {allowedTransitions.map((status) => {
                          const config =
                            STATUS_OPTIONS[status] ?? STATUS_OPTIONS.processing;
                          return (
                            <SelectItem
                              key={status}
                              value={status}
                              className={
                                status === "cancelled"
                                  ? "py-2 hover:bg-rose-500/20 text-rose-400"
                                  : "py-2 hover:bg-white/5"
                              }
                            >
                              <div className="flex items-center gap-2">
                                <config.icon className="h-4 w-4 text-amber-400" />
                                {config.label}
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  </div>

                  {newStatus === "shipped" && (
                    <div className="space-y-2 animate-in slide-in-from-right-4 duration-300">
                      <Label
                        htmlFor="tracking-number"
                        className="text-xs font-bold text-muted-foreground uppercase tracking-widest ml-1"
                      >
                        Tracking Code (optional)
                      </Label>
                      <Input
                        id="tracking-number"
                        placeholder="LUX-TR-XXXXXX"
                        className="h-12 rounded-xl bg-white/5 border-white/10 text-white"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                      />
                      {!trackingNumber && (
                        <p className="text-[10px] font-semibold text-muted-foreground/70 uppercase tracking-wider ml-1">
                          Blank will be auto-generated on the server
                        </p>
                      )}
                    </div>
                  )}
                  {allowedTransitions.length === 0 && (
                    <p className="text-xs font-semibold text-muted-foreground/70 ml-1">
                      No further transitions are available for this order&apos;s
                      current status.
                    </p>
                  )}
                </div>

                <Button
                  onClick={handleUpdateOrderStatus}
                  disabled={
                    !newStatus ||
                    !orderDetails ||
                    !canTransitionOrder(orderDetails.order.status, newStatus) ||
                    isSending
                  }
                  className="h-12 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-sm shadow-lg shadow-amber-600/20"
                >
                  {isSending ? (
                    "Processing Transition..."
                  ) : newStatus === "shipped" || newStatus === "delivered" ? (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Commit Change & Dispatch Metadata
                    </>
                  ) : (
                    "Apply Status Transformation"
                  )}
                </Button>

                {(newStatus === "shipped" || newStatus === "delivered") && (
                  <div className="flex items-center justify-center gap-2 text-[10px] font-bold text-amber-400/80 uppercase tracking-widest">
                    <Send className="h-3 w-3" />
                    Customer will receive verified logistics email
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
