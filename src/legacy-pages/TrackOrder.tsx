"use client";

import * as React from "react";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Package,
  Truck,
  CheckCircle,
  Clock,
  AlertCircle,
  MessageCircle,
} from "lucide-react";
import { supabaseExtended as supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { formatCurrency } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogTrigger } from "@/shared/ui/dialog";
import { OrderChat } from "@/features/orders/components/OrderChat";
import { useAuth } from "@/app/providers/AuthContext";
import { logger } from "@/shared/lib/logger";

interface OrderItem {
  id: string;
  product_name: string;
  quantity: number;
  price: number;
  size: string | null;
  color: string | null;
}

interface Shipment {
  id: string;
  tracking_number: string | null;
  carrier: string | null;
  status: string;
  shipped_at: string | null;
  delivered_at: string | null;
}

interface TrackedOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number | null;
  shipping_cost: number | null;
  tax_amount: number | null;
  discount_amount: number | null;
  tracking_number: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  created_at: string;
  updated_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  order_items: OrderItem[];
  shipment: Shipment | null;
}

interface TrackRpcRow {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number | null;
  shipping_cost: number | null;
  tax_amount: number | null;
  discount_amount: number | null;
  tracking_number: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  created_at: string;
  updated_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  order_items: unknown;
  shipment: unknown;
}

const TrackOrder = () => {
  const searchParams = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(
    () => searchParams?.get("order") || "",
  );
  const [email, setEmail] = useState("");
  const [orderData, setOrderData] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [trackedOrderId, setTrackedOrderId] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  // Realtime subscription lifecycle — managed by useEffect, not inside handleTrack
  useEffect(() => {
    if (!trackedOrderId || !user) return;

    const channel = supabase
      .channel(`customer_chat_updates_${trackedOrderId}`)
      .on<{ sender_id: string }>(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_chat_messages",
          filter: `order_id=eq.${trackedOrderId}`,
        },
        (payload) => {
          if (payload.new.sender_id !== user.id) {
            setUnreadCount((prev) => prev + 1);
          }
        },
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [trackedOrderId, user]);

  const parseOrderRow = (row: TrackRpcRow): TrackedOrder => ({
    id: row.id,
    order_number: row.order_number,
    status: row.status,
    total_amount: row.total_amount,
    subtotal: row.subtotal,
    shipping_cost: row.shipping_cost,
    tax_amount: row.tax_amount,
    discount_amount: row.discount_amount,
    tracking_number: row.tracking_number,
    shipping_address_line1: row.shipping_address_line1,
    shipping_address_line2: row.shipping_address_line2,
    shipping_city: row.shipping_city,
    shipping_state: row.shipping_state,
    shipping_postal_code: row.shipping_postal_code,
    shipping_country: row.shipping_country,
    created_at: row.created_at,
    updated_at: row.updated_at,
    shipped_at: row.shipped_at,
    delivered_at: row.delivered_at,
    order_items: (row.order_items || []) as OrderItem[],
    shipment: (row.shipment || null) as Shipment | null,
  });

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setOrderData(null);
    setTrackedOrderId(null);

    try {
      const { data, error } = await supabase.rpc("track_order_by_credentials", {
        p_order_number: orderNumber.trim(),
        p_email: email.trim(),
      });

      if (error) {
        logger.error("Error tracking order", error);
        toast.error("Error", {
          description: "Failed to track order. Please try again.",
        });
        setLoading(false);
        return;
      }

      const rows = (data || []) as TrackRpcRow[];
      if (rows.length === 0) {
        toast.error("Order not found", {
          description: "No order found with this order number and email.",
        });
        setLoading(false);
        return;
      }

      const order = parseOrderRow(rows[0]);
      setOrderData(order);

      // Fetch unread count if user is logged in
      if (user) {
        const { data: unreadData, error: unreadError } = await supabase
          .from("order_chat_messages")
          .select("id")
          .eq("order_id", order.id)
          .eq("is_read", false)
          .neq("sender_id", user.id);

        if (!unreadError) {
          setUnreadCount((unreadData || []).length);
        }
      }

      setTrackedOrderId(order.id);
    } catch (error) {
      logger.error("Error tracking order", error);
      toast.error("Error", {
        description: "Failed to track order. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-6 w-6 text-yellow-500" />;
      case "paid":
      case "processing":
        return <Package className="h-6 w-6 text-blue-500" />;
      case "shipped":
        return <Truck className="h-6 w-6 text-orange-500" />;
      case "out_for_delivery":
        return <Truck className="h-6 w-6 text-amber-600" />;
      case "delivered":
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case "cancelled":
      case "refunded":
        return <AlertCircle className="h-6 w-6 text-red-500" />;
      default:
        return <Package className="h-6 w-6 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "text-yellow-600";
      case "paid":
      case "processing":
        return "text-blue-600";
      case "shipped":
        return "text-orange-600";
      case "out_for_delivery":
        return "text-amber-600";
      case "delivered":
        return "text-green-600";
      case "cancelled":
      case "refunded":
        return "text-red-600";
      default:
        return "text-muted-foreground";
    }
  };

  const isStepCompleted = (step: string) => {
    if (!orderData) return false;
    const status = orderData.status;
    const ORDER_FLOW = [
      "pending",
      "paid",
      "processing",
      "shipped",
      "out_for_delivery",
      "delivered",
    ];
    const currentIdx = ORDER_FLOW.indexOf(status);
    const stepIdx = ORDER_FLOW.indexOf(step === "placed" ? "pending" : step);

    if (step === "placed") return true;
    if (currentIdx === -1 || stepIdx === -1) return false;
    return currentIdx >= stepIdx;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="grow container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">Track Your Order</h1>
          <p className="text-muted-foreground mb-8">
            Enter your order number and email to track your shipment
          </p>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Order Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleTrack} className="space-y-4">
                <div>
                  <label
                    htmlFor="orderNumber"
                    className="block text-sm font-medium mb-2"
                  >
                    Order Number
                  </label>
                  <Input
                    id="orderNumber"
                    type="text"
                    placeholder="e.g., ORD-1737..."
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium mb-2"
                  >
                    Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Tracking..." : "Track Order"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {orderData && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Order Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold">
                          Order #{orderData.order_number}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Placed on{" "}
                          {format(new Date(orderData.created_at), "PPP")}
                        </p>
                      </div>
                      <div className="text-right">
                        {getStatusIcon(orderData.status)}
                        <p
                          className={`text-sm font-medium mt-1 capitalize ${getStatusColor(orderData.status)}`}
                        >
                          {orderData.status}
                        </p>
                      </div>
                    </div>

                    {user &&
                      (orderData.status === "shipped" ||
                        orderData.status === "out_for_delivery") && (
                        <Dialog
                          onOpenChange={(open) => {
                            if (!open) setUnreadCount(0);
                          }}
                        >
                          <DialogTrigger asChild>
                            <Button className="w-full relative bg-amber-500 hover:bg-amber-600 text-white gap-2 py-6">
                              <MessageCircle className="h-5 w-5" />
                              Chat with Courier
                              {unreadCount > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white animate-pulse">
                                  {unreadCount}
                                </span>
                              )}
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="p-0 border-none bg-transparent max-w-sm">
                            <OrderChat
                              orderId={orderData.id}
                              currentUserId={user.id}
                              role="customer"
                            />
                          </DialogContent>
                        </Dialog>
                      )}

                    {/* Tracking Information */}
                    {(orderData.tracking_number ||
                      orderData.shipment?.tracking_number) && (
                      <div className="border rounded-lg p-4 bg-muted/50">
                        <div className="flex items-center gap-2 mb-2">
                          <Truck className="h-5 w-5 text-primary" />
                          <p className="font-semibold">Tracking Information</p>
                        </div>
                        <p className="text-sm text-muted-foreground mb-1">
                          Tracking Number:{" "}
                          <span className="font-mono font-medium text-foreground">
                            {orderData.tracking_number ||
                              orderData.shipment?.tracking_number}
                          </span>
                        </p>
                        {orderData.shipment?.carrier && (
                          <p className="text-sm text-muted-foreground">
                            Carrier:{" "}
                            <span className="font-medium text-foreground">
                              {orderData.shipment.carrier}
                            </span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Order Timeline */}
                    <div className="border-t pt-4">
                      <h3 className="font-semibold mb-4">Order Timeline</h3>
                      <div className="space-y-4">
                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          </div>
                          <div className="grow">
                            <p className="font-medium">Order Placed</p>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(orderData.created_at), "PPp")}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {isStepCompleted("paid") ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="grow">
                            <p
                              className={`font-medium ${!isStepCompleted("paid") && "text-muted-foreground"}`}
                            >
                              Payment Confirmed
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {isStepCompleted("paid")
                                ? "Payment has been confirmed"
                                : "Awaiting payment confirmation"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {isStepCompleted("processing") ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="grow">
                            <p
                              className={`font-medium ${!isStepCompleted("processing") && "text-muted-foreground"}`}
                            >
                              Processing
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {isStepCompleted("processing")
                                ? "Your order is being prepared"
                                : "Waiting to be processed"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {isStepCompleted("shipped") ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="grow">
                            <p
                              className={`font-medium ${!isStepCompleted("shipped") && "text-muted-foreground"}`}
                            >
                              Shipped
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {orderData.shipped_at
                                ? format(new Date(orderData.shipped_at), "PPp")
                                : "Awaiting shipment"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {isStepCompleted("out_for_delivery") ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="grow">
                            <p
                              className={`font-medium ${!isStepCompleted("out_for_delivery") && "text-muted-foreground"}`}
                            >
                              Out for Delivery
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {isStepCompleted("out_for_delivery")
                                ? "Your order is on its way to you"
                                : "Awaiting dispatch"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-4">
                          <div className="mt-1">
                            {isStepCompleted("delivered") ? (
                              <CheckCircle className="h-5 w-5 text-green-500" />
                            ) : (
                              <Clock className="h-5 w-5 text-muted-foreground" />
                            )}
                          </div>
                          <div className="grow">
                            <p
                              className={`font-medium ${!isStepCompleted("delivered") && "text-muted-foreground"}`}
                            >
                              Delivered
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {orderData.delivered_at
                                ? format(
                                    new Date(orderData.delivered_at),
                                    "PPp",
                                  )
                                : "Not yet delivered"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Items */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {orderData.order_items?.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-start border-b pb-4 last:border-0"
                      >
                        <div className="grow">
                          <p className="font-medium">{item.product_name}</p>
                          {(item.size || item.color) && (
                            <p className="text-sm text-muted-foreground">
                              {item.size && `Size: ${item.size}`}
                              {item.size && item.color && " • "}
                              {item.color && `Color: ${item.color}`}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground">
                            Quantity: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                    <div className="flex justify-between items-center pt-4 border-t font-semibold">
                      <span>Total Amount</span>
                      <span className="text-lg">
                        {formatCurrency(orderData.total_amount)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Shipping Address */}
              <Card>
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-sm space-y-1">
                    <p>{orderData.shipping_address_line1}</p>
                    {orderData.shipping_address_line2 && (
                      <p>{orderData.shipping_address_line2}</p>
                    )}
                    <p>
                      {orderData.shipping_city}, {orderData.shipping_state}{" "}
                      {orderData.shipping_postal_code}
                    </p>
                    <p>{orderData.shipping_country}</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TrackOrder;
