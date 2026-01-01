import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Package, Truck, CheckCircle, Clock, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useEffect } from "react";
import { ReviewForm } from "@/components/ReviewForm";
import { useOrderTracking } from "@/hooks/useOrderTracking";
import { OrderTrackingBadge } from "@/components/OrderTrackingBadge";
import { RealtimeIndicator } from "@/components/RealtimeIndicator";

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  price: number;
  color: string | null;
  size: string | null;
}

interface Order {
  id: string;
  order_number: string;
  created_at: string;
  status: string;
  total_amount: number;
  order_items: OrderItem[];
}

const OrderHistory = () => {
  const [reviewingProduct, setReviewingProduct] = useState<{ id: string; name: string } | null>(null);
  const [userId, setUserId] = useState<string | undefined>(undefined);

  // Get user ID and enable real-time tracking
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserId(user?.id);
    });
  }, []);

  // Enable real-time order tracking with notifications
  useOrderTracking(userId);

  const { data: orders, isLoading, refetch } = useQuery({
    queryKey: ["user-orders", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items(*)
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as Order[];
    },
  });

  // Refetch orders when realtime updates occur
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel('order-refetch-listener')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `user_id=eq.${userId}`
        },
        () => {
          refetch();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, refetch]);

  const getStatusDetails = (status: string) => {
    const statuses: Record<string, { label: string; icon: JSX.Element; variant: "secondary" | "default"; className?: string }> = {
      pending: {
        label: "Processing",
        icon: <Clock className="h-4 w-4" />,
        variant: "secondary",
      },
      processing: {
        label: "Processing",
        icon: <Clock className="h-4 w-4" />,
        variant: "secondary",
      },
      shipped: {
        label: "In Transit",
        icon: <Truck className="h-4 w-4" />,
        variant: "default",
      },
      delivered: {
        label: "Delivered",
        icon: <CheckCircle className="h-4 w-4" />,
        variant: "default",
        className: "bg-green-500 hover:bg-green-600",
      },
      completed: {
        label: "Completed",
        icon: <CheckCircle className="h-4 w-4" />,
        variant: "default",
        className: "bg-green-500 hover:bg-green-600",
      },
      cancelled: {
        label: "Cancelled",
        icon: <Package className="h-4 w-4" />,
        variant: "secondary",
        className: "bg-red-500 hover:bg-red-600",
      },
    };
    return statuses[status] || statuses.pending;
  };

  const canReview = (status: string) => {
    return status === "delivered" || status === "completed";
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 flex-1">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <h1 className="text-4xl font-bold">Order History</h1>
            <RealtimeIndicator isConnected={!!userId} />
          </div>

          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your orders...</p>
            </div>
          ) : !orders || orders.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No orders yet</h3>
                <p className="text-muted-foreground mb-4">
                  Start shopping to see your order history here
                </p>
                <Button asChild>
                  <Link to="/products">Browse Products</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
            {orders.map((order) => {
              const statusDetails = getStatusDetails(order.status);
              return (
                <Card key={order.id} className="overflow-hidden">
                  <CardHeader className="bg-muted/30">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg">{order.order_number}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          Ordered on {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={statusDetails.variant}
                          className={`flex items-center gap-1 ${statusDetails.className ? statusDetails.className : ''}`}
                        >
                          {statusDetails.icon}
                          {statusDetails.label}
                        </Badge>
                        <OrderTrackingBadge status={order.status} />
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6">
                    <div className="space-y-3 mb-6">
                      {order.order_items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center">
                          <div className="flex-1">
                            <span className="text-sm font-medium">{item.product_name}</span>
                            {(item.size || item.color) && (
                              <span className="text-xs text-muted-foreground ml-2">
                                {[item.size, item.color].filter(Boolean).join(", ")}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground ml-2">× {item.quantity}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-semibold text-sm">
                              ${(item.price * item.quantity).toFixed(2)}
                            </span>
                            {canReview(order.status) && (
                              <Dialog open={reviewingProduct?.id === item.product_id} onOpenChange={(open) => {
                                if (!open) setReviewingProduct(null);
                              }}>
                                <DialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setReviewingProduct({ id: item.product_id, name: item.product_name })}
                                  >
                                    <Star className="h-4 w-4 mr-1" />
                                    Review
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Review {item.product_name}</DialogTitle>
                                    <DialogDescription>
                                      Share your experience with this product
                                    </DialogDescription>
                                  </DialogHeader>
                                  <ReviewForm
                                    productId={item.product_id || ''}
                                    onReviewSubmitted={() => {
                                      setReviewingProduct(null);
                                    }}
                                  />
                                </DialogContent>
                              </Dialog>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t pt-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total</p>
                        <p className="text-2xl font-bold">
                          ${order.total_amount.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/track-order?order=${order.order_number}`}>
                            Track Order
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default OrderHistory;
