"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/app/providers/AuthContext";
import { supabase } from "@/shared/lib/supabase/client";
import { useAdminOrderActions } from "@/features/admin/hooks/useAdminOrderActions";
import { Card, CardContent } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  MapPin,
  Navigation,
  Phone,
  CheckCircle,
  Package,
  Truck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { toast } from "sonner";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { sendOrderStatusEmail } from "@/shared/lib/orderEmails";

interface Delivery {
  id: string;
  order_number: string;
  customer: string;
  address: string;
  city: string;
  phone: string;
  status: string;
  created_at: string;
  packages: number;
  instructions: string;
  assignment_status: string;
}

const STATUS_FLOW: Record<string, string> = {
  shipped: "out_for_delivery",
  out_for_delivery: "delivered",
};

const STATUS_LABELS: Record<string, string> = {
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
};

interface DeliveryCardProps {
  delivery: Delivery;
  updatingId: string | null;
  onStatusUpdate: (id: string, status: string) => void;
  onOpenMap: (address: string) => void;
  onCall: (phone: string) => void;
}

const DeliveryCard = ({
  delivery,
  updatingId,
  onStatusUpdate,
  onOpenMap,
  onCall,
}: DeliveryCardProps) => {
  const nextStatus = STATUS_FLOW[delivery.status];
  const isUpdating = updatingId === delivery.id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="overflow-hidden border-l-4 border-l-amber-500 hover:shadow-md transition-shadow">
        <CardContent className="p-5">
          <div className="flex justify-between items-start mb-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-lg truncate">
                  {delivery.order_number}
                </h3>
                <Badge
                  variant={
                    delivery.status === "out_for_delivery"
                      ? "default"
                      : "secondary"
                  }
                  className="capitalize text-xs"
                >
                  {STATUS_LABELS[delivery.status] ?? delivery.status}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {delivery.customer} ·{" "}
                {format(new Date(delivery.created_at), "MMM dd, h:mm a")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenMap(delivery.address)}
              title="Open in Maps"
            >
              <Navigation className="h-5 w-5 text-amber-600" />
            </Button>
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
              <p className="text-sm font-medium text-foreground">
                {delivery.address}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Package className="h-5 w-5 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                {delivery.packages} Package(s)
              </p>
            </div>
            {delivery.instructions && (
              <div className="bg-amber-50 dark:bg-amber-950/30 p-3 rounded-lg text-sm text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <span className="font-semibold">Note:</span>{" "}
                {delivery.instructions}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-border">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => onCall(delivery.phone)}
            >
              <Phone className="h-4 w-4 mr-2" />
              Call
            </Button>
            {nextStatus ? (
              <Button
                className={`w-full ${
                  nextStatus === "delivered"
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-amber-600 hover:bg-amber-700"
                } text-white`}
                onClick={() => onStatusUpdate(delivery.id, nextStatus)}
                disabled={isUpdating}
              >
                {isUpdating ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : nextStatus === "delivered" ? (
                  <CheckCircle className="h-4 w-4 mr-2" />
                ) : (
                  <Truck className="h-4 w-4 mr-2" />
                )}
                {STATUS_LABELS[nextStatus]}
              </Button>
            ) : (
              <Button variant="secondary" className="w-full" disabled>
                <CheckCircle className="h-4 w-4 mr-2" />
                Completed
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

const DeliveryDashboard = () => {
  const { user } = useAuth();
  const { transitionOrder } = useAdminOrderActions();
  const [activeTab, setActiveTab] = useState("active");
  const [loading, setLoading] = useState(true);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchDeliveries = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);

      const { data: assignments, error: assignError } = await supabase
        .from("delivery_assignments")
        .select("order_id, status, notes")
        .eq("delivery_user_id", user.id);

      if (assignError) throw assignError;

      if (!assignments || assignments.length === 0) {
        setDeliveries([]);
        return;
      }

      const orderIds = assignments.map((a) => a.order_id);

      const { data, error } = await supabase
        .from("orders")
        .select(
          `id, order_number, status, shipping_address_line1, shipping_city, shipping_state, notes, created_at,
          profiles:user_id (full_name, phone)`,
        )
        .in("id", orderIds)
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const assignmentMap = new Map(assignments.map((a) => [a.order_id, a]));

      // Cast: supabase typegen can't resolve the orders.user_id -> profiles join,
      // so the inferred row is a SelectQueryError. The relation works at runtime.
      type DeliveryOrderRow = {
        id: string;
        order_number: string;
        status: string;
        shipping_address_line1: string | null;
        shipping_city: string | null;
        shipping_state: string | null;
        notes: string | null;
        created_at: string;
        profiles: { full_name: string | null; phone: string | null } | null;
      };
      const transformed: Delivery[] = (
        (data ?? []) as unknown as DeliveryOrderRow[]
      ).map((order) => {
        const assignment = assignmentMap.get(order.id);
        return {
          id: order.id,
          order_number: order.order_number,
          customer: order.profiles?.full_name ?? "Customer",
          address: [
            order.shipping_address_line1,
            order.shipping_city,
            order.shipping_state,
          ]
            .filter(Boolean)
            .join(", "),
          city: order.shipping_city ?? "",
          phone: order.profiles?.phone ?? "",
          status: order.status,
          created_at: order.created_at,
          packages: 1,
          instructions: assignment?.notes || order.notes || "",
          assignment_status: assignment?.status ?? "assigned",
        };
      });

      setDeliveries(transformed);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      toast.error("Failed to load deliveries: " + message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchDeliveries();
  }, [fetchDeliveries]);

  useEffect(() => {
    const channel = supabase
      .channel("delivery-assignments-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "delivery_assignments" },
        () => fetchDeliveries(),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders" },
        () => fetchDeliveries(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchDeliveries]);

  const handleStatusUpdate = useCallback(
    async (orderId: string, newStatus: string) => {
      if (!user?.id) return;
      try {
        setUpdatingId(orderId);

        // Ship through the canonical RPC so the status change is validated
        // server-side (the live status is read from local state).
        const currentStatus =
          deliveries.find((d) => d.id === orderId)?.status ?? "";

        const result = await transitionOrder(orderId, newStatus, currentStatus);
        if (!result.success) {
          throw new Error(result.error_message ?? "Transition failed");
        }

        const assignmentStatus =
          newStatus === "delivered"
            ? "delivered"
            : newStatus === "out_for_delivery"
              ? "in_transit"
              : "assigned";

        await supabase
          .from("delivery_assignments")
          .update({
            status: assignmentStatus,
            ...(newStatus === "delivered"
              ? { delivered_at: new Date().toISOString() }
              : {}),
            ...(newStatus === "out_for_delivery"
              ? { picked_up_at: new Date().toISOString() }
              : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("order_id", orderId)
          .eq("delivery_user_id", user.id);

        toast.success(
          `Order marked as ${STATUS_LABELS[newStatus] ?? newStatus}`,
        );
        setDeliveries((prev) =>
          prev.map((d) =>
            d.id === orderId
              ? { ...d, status: newStatus, assignment_status: assignmentStatus }
              : d,
          ),
        );

        if (newStatus === "delivered") {
          const emailResult = await sendOrderStatusEmail(orderId, newStatus);
          if (emailResult.error) {
            toast.error(
              `Status updated, but email failed: ${emailResult.error}`,
            );
          } else if (emailResult.skipped) {
            toast.info("Delivery confirmed", {
              description:
                "Customer has disabled email notifications for this update.",
            });
          } else {
            toast.success("Delivery confirmed and customer notified via email");
          }
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Unknown error";
        toast.error("Failed to update: " + message);
      } finally {
        setUpdatingId(null);
      }
    },
    [user?.id, deliveries, transitionOrder],
  );

  const openMap = useCallback((address: string) => {
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      "_blank",
    );
  }, []);

  const callCustomer = useCallback((phone: string) => {
    if (phone) window.location.href = `tel:${phone}`;
    else toast.error("No phone number available");
  }, []);

  const filtered = deliveries.filter((d) => {
    const q = searchQuery.toLowerCase();
    if (
      q &&
      !d.order_number.toLowerCase().includes(q) &&
      !d.address.toLowerCase().includes(q) &&
      !d.customer.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (activeTab === "active") return d.status !== "delivered";
    if (activeTab === "completed") return d.status === "delivered";
    return true;
  });

  const activeCount = deliveries.filter((d) => d.status !== "delivered").length;
  const completedCount = deliveries.filter(
    (d) => d.status === "delivered",
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-foreground">
            My Deliveries
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {activeCount} active · {completedCount} completed
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchDeliveries}
          className="rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      <SearchInput
        placeholder="Search order #, address, or customer..."
        className="bg-background"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        onClear={() => setSearchQuery("")}
      />

      <Tabs
        defaultValue="active"
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="active">Active ({activeCount})</TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4 mt-4">
          {filtered.length > 0 ? (
            filtered.map((d) => (
              <DeliveryCard
                key={d.id}
                delivery={d}
                updatingId={updatingId}
                onStatusUpdate={handleStatusUpdate}
                onOpenMap={openMap}
                onCall={callCustomer}
              />
            ))
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-3 text-emerald-500" />
              <p className="font-medium">No assigned deliveries!</p>
              <p className="text-sm mt-1">
                Orders will appear here when assigned to you.
              </p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4 mt-4">
          {filtered.length > 0 ? (
            filtered.map((d) => (
              <DeliveryCard
                key={d.id}
                delivery={d}
                updatingId={updatingId}
                onStatusUpdate={handleStatusUpdate}
                onOpenMap={openMap}
                onCall={callCustomer}
              />
            ))
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No completed deliveries yet</p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DeliveryDashboard;
