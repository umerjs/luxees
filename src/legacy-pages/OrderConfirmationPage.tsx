"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import { Badge } from "@/shared/ui/badge";
import { InlineLoader } from "@/shared/ui/loading";
import { supabase } from "@/shared/lib/supabase/client";
import { formatCurrency } from "@/shared/lib/utils";
import {
  CheckCircle,
  Package,
  MapPin,
  Clock,
  Truck,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";

interface OrderItemRow {
  product_id: string | null;
  product_name: string;
  quantity: number;
  price: number;
  size?: string | null;
  color?: string | null;
}

interface OrderNotes {
  name?: string;
  email?: string;
  phone?: string;
  delivery_method?: string;
  payment_method?: string;
}

interface OrderData {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number | null;
  shipping_cost: number | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  notes: string | null;
  created_at: string;
  order_items: OrderItemRow[];
}

const ESTIMATED_DELIVERY: Record<string, string> = {
  standard: "5-7 business days",
  express: "1-2 business days",
};

const OrderConfirmationPage = () => {
  const searchParams = useSearchParams();
  const orderId = searchParams?.get("orderId") ?? null;
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<OrderData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      setError(true);
      return;
    }

    const fetchOrder = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from("orders")
          .select(
            "*, order_items (product_id, product_name, quantity, price, size, color)",
          )
          .eq("id", orderId)
          .maybeSingle();

        if (fetchError || !data) {
          setError(true);
        } else {
          setOrder(data as unknown as OrderData);
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background">
        <InlineLoader text="Loading order details..." />
      </div>
    );
  }

  let parsedNotes: Record<string, unknown>;
  try {
    parsedNotes = order?.notes ? JSON.parse(order.notes) : {};
  } catch {
    parsedNotes = {};
  }
  const notes: OrderNotes = parsedNotes as OrderNotes;
  const deliveryMethod = notes.delivery_method ?? "standard";
  const estimatedDelivery =
    ESTIMATED_DELIVERY[deliveryMethod] ?? "5-7 business days";

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="grow container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          {order ? (
            <>
              <div className="text-center mb-10">
                <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-emerald-500/15 mb-6">
                  <CheckCircle className="h-12 w-12 text-emerald-400" />
                </div>
                <h1 className="text-3xl font-bold mb-2">
                  Order Placed Successfully!
                </h1>
                <p className="text-muted-foreground">
                  Thank you for your purchase. Your order has been received.
                </p>
              </div>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Order Summary
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Order ID</span>
                    <span className="font-mono font-bold tracking-wider">
                      #{order.order_number}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Customer</span>
                    <span>
                      {notes.name ?? "—"} | {notes.phone ?? "—"}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-start justify-between">
                    <span className="text-muted-foreground">
                      Delivery Address
                    </span>
                    <span className="text-right max-w-xs">
                      {order.shipping_address_line1}
                      {order.shipping_address_line2 &&
                        `, ${order.shipping_address_line2}`}
                      <br />
                      {order.shipping_city}, {order.shipping_state}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Delivery Method
                    </span>
                    <Badge
                      variant={
                        deliveryMethod === "express" ? "warning" : "secondary"
                      }
                    >
                      <Truck className="h-3.5 w-3.5 mr-1" />
                      {deliveryMethod === "express"
                        ? "Express Delivery"
                        : "Standard Delivery"}
                    </Badge>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Estimated Delivery
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      {estimatedDelivery}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5" />
                    Items
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {order.order_items.map((item, index) => (
                      <div
                        key={
                          item.product_id
                            ? `${item.product_id}-${index}`
                            : `item-${index}`
                        }
                        className="flex justify-between py-2 border-b border-border/50 last:border-0"
                      >
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-sm text-muted-foreground">
                            Qty: {item.quantity}
                            {item.size && ` | Size: ${item.size}`}
                            {item.color && ` | Color: ${item.color}`}
                          </p>
                        </div>
                        <p className="font-semibold tabular-nums">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <Separator className="my-4" />

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="tabular-nums">
                        {formatCurrency(order.subtotal ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Delivery</span>
                      <span className="tabular-nums">
                        {order.shipping_cost && order.shipping_cost > 0
                          ? formatCurrency(order.shipping_cost)
                          : "Free"}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="tabular-nums text-amber-600">
                        {formatCurrency(order.total_amount)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="text-center">
                <Button asChild size="lg" className="h-12 px-8">
                  <Link href="/">
                    Continue Shopping
                    <ShoppingBag className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </>
          ) : (
            <div className="text-center py-20">
              <div className="inline-flex items-center justify-center h-20 w-20 rounded-full bg-destructive/15 mb-6">
                <AlertCircle className="h-12 w-12 text-destructive" />
              </div>
              <h1 className="text-2xl font-bold mb-2">Order not found</h1>
              <p className="text-muted-foreground mb-8">
                We couldn't find an order with that ID. It may have been removed
                or the link is invalid.
              </p>
              <Button asChild variant="outline" size="lg">
                <Link href="/">Back to Home</Link>
              </Button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OrderConfirmationPage;
