"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { CheckCircle, Package, Mail, Loader2, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { trackPurchase, formatProduct } from "@/shared/lib/analytics";
import { formatCurrency } from "@/shared/lib/utils";

interface OrderItemRow {
  product_id: string | null;
  product_name: string;
  quantity: number;
  price: number;
}

interface OrderDetails {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number | null;
  shipping_cost: number | null;
  tax_amount: number | null;
  discount_amount: number | null;
  shipping_address_line1: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  created_at: string;
  payment_method?: string | null;
  order_items: OrderItemRow[];
}

const OrderSuccess = () => {
  const searchParams = useSearchParams();
  const orderNumber = searchParams?.get("order") ?? null;
  const sessionId = searchParams?.get("session_id") ?? null;
  const [loading, setLoading] = useState(true);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [purchaseTracked, setPurchaseTracked] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"stripe" | "cod">("cod");
  const [fetchError, setFetchError] = useState(false);

  useEffect(() => {
    const verifyAndFetchOrder = async () => {
      setFetchError(false);
      let resolvedOrderNumber = orderNumber;

      if (sessionId) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session) {
            const { data, error } = await supabase.functions.invoke(
              "verify-stripe-payment",
              {
                body: { sessionId },
                headers: { Authorization: `Bearer ${session.access_token}` },
              },
            );
            if (!error && data?.orderNumber) {
              resolvedOrderNumber = data.orderNumber;
              setPaymentMethod("stripe");
              window.history.replaceState(
                {},
                "",
                `${window.location.pathname}?order=${data.orderNumber}`,
              );
            }
          }
        } catch {
          setFetchError(true);
        }
      }

      if (resolvedOrderNumber) {
        try {
          const { data, error } = await supabase
            .from("orders")
            .select(
              `*, order_items (product_id, product_name, quantity, price)`,
            )
            .eq("order_number", resolvedOrderNumber)
            .maybeSingle();

          if (error) throw error;
          setOrderDetails(data ?? null);
        } catch {
          setFetchError(true);
        }
      }
      setLoading(false);
    };

    verifyAndFetchOrder();
  }, [orderNumber, sessionId]);

  useEffect(() => {
    if (!orderDetails || purchaseTracked) return;

    const items = (orderDetails.order_items ?? []).map(
      (item: OrderItemRow, index: number) =>
        formatProduct(
          {
            id: item.product_id ?? "unknown",
            name: item.product_name,
            price: item.price,
          },
          item.quantity,
          index,
        ),
    );
    trackPurchase(
      orderDetails.order_number,
      orderDetails.total_amount,
      items,
      orderDetails.tax_amount ?? undefined,
      orderDetails.shipping_cost ?? undefined,
    );
    setPurchaseTracked(true);
  }, [orderDetails, purchaseTracked]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-muted dark:bg-card">
        <Loader2
          className="h-10 w-10 animate-spin text-amber-600"
          aria-hidden
        />
        <p className="text-sm font-medium text-muted-foreground">
          Confirming your order…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="grow container mx-auto px-4 py-12">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
            <p className="text-muted-foreground">
              Thank you for your purchase. Your order has been received and will
              be delivered soon.
            </p>
          </div>

          {orderDetails ? (
            <>
              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Order Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-sm text-muted-foreground">
                        Order Number
                      </span>
                      <p className="font-semibold">
                        #{orderDetails.order_number}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">
                        Status
                      </span>
                      <p className="font-semibold text-green-600 capitalize">
                        {orderDetails.status}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">
                        Order Date
                      </span>
                      <p className="font-semibold">
                        {new Date(orderDetails.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-sm text-muted-foreground">
                        Payment Method
                      </span>
                      <p className="font-semibold">
                        {paymentMethod === "stripe"
                          ? "Stripe"
                          : "Cash on Delivery"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Order Items</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {orderDetails.order_items.map((item, index) => (
                      <div
                        key={
                          item.product_id
                            ? `${item.product_id}-${index}`
                            : `item-${index}`
                        }
                        className="flex justify-between py-2 border-b last:border-0"
                      >
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          <p className="text-sm text-muted-foreground">
                            Quantity: {item.quantity}
                          </p>
                        </div>
                        <p className="font-semibold tabular-nums">
                          {formatCurrency(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 pt-4 border-t space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal</span>
                      <span className="tabular-nums">
                        {formatCurrency(orderDetails.subtotal ?? 0)}
                      </span>
                    </div>
                    {(orderDetails.discount_amount ?? 0) > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Discount</span>
                        <span className="tabular-nums">
                          -{formatCurrency(orderDetails.discount_amount ?? 0)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Shipping</span>
                      <span className="tabular-nums">
                        {formatCurrency(orderDetails.shipping_cost ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tax</span>
                      <span className="tabular-nums">
                        {formatCurrency(orderDetails.tax_amount ?? 0)}
                      </span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                      <span>Total</span>
                      <span className="tabular-nums text-amber-600">
                        {formatCurrency(orderDetails.total_amount)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>Shipping Address</CardTitle>
                </CardHeader>
                <CardContent>
                  <p>{orderDetails.shipping_address_line1}</p>
                  <p>
                    {orderDetails.shipping_city}, {orderDetails.shipping_state}{" "}
                    {orderDetails.shipping_postal_code}
                  </p>
                  <p>{orderDetails.shipping_country}</p>
                </CardContent>
              </Card>
            </>
          ) : fetchError ? (
            <Card className="mb-6 border-amber-200 dark:border-amber-800">
              <CardContent className="pt-8 pb-8 text-center">
                <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-3" />
                <h2 className="font-semibold text-lg mb-1">
                  We couldn’t load this order
                </h2>
                <p className="text-muted-foreground text-sm mb-4">
                  Order #{orderNumber ?? "N/A"} may still have been placed.
                  Check your email or order history.
                </p>
                <Button asChild variant="outline">
                  <Link href="/contact">Contact support</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="mb-6">
              <CardContent className="pt-8 pb-8 text-center">
                <p className="text-muted-foreground">
                  Order #{orderNumber ?? "N/A"} — details will be available
                  shortly.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <Card>
              <CardContent className="pt-6">
                <Mail className="h-8 w-8 mx-auto mb-2 text-primary" />
                <h3 className="font-semibold mb-1 text-center">
                  Confirmation Email
                </h3>
                <p className="text-sm text-muted-foreground text-center">
                  We've sent a confirmation email with your order details
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <Package className="h-8 w-8 mx-auto mb-2 text-primary" />
                <h3 className="font-semibold mb-1 text-center">
                  Track Your Order
                </h3>
                <p className="text-sm text-muted-foreground text-center">
                  You'll receive tracking information once shipped
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild>
              <Link href="/orders">View Order History</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/products">Continue Shopping</Link>
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OrderSuccess;
