"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import { supabase } from "@/shared/lib/supabase/client";
import {
  Package,
  Barcode,
  ArrowRight,
  ClipboardList,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { format } from "date-fns";
import { formatCurrency, getErrorMessage } from "@/shared/lib/utils";
import { toast } from "sonner";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { useAuth } from "@/app/providers/AuthContext";
import { logger } from "@/shared/lib/logger";
import { useAdminOrderActions } from "@/features/admin/hooks/useAdminOrderActions";

interface StockProduct {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
  image_url: string | null;
}

interface PendingOrder {
  id: string;
  order_number?: string | null;
  status: string;
  created_at: string;
  total_amount: number;
  notes?: string | null;
  shipping_city?: string | null;
}

const WarehouseDashboard = () => {
  const { user } = useAuth();
  const { transitionOrder } = useAdminOrderActions();
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [lowStockCount, setLowStockCount] = useState(0);
  const [shippedToday, setShippedToday] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);
  const [searchResults, setSearchResults] = useState<StockProduct[]>([]);
  const [searching, setSearching] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [ordersRes, lowStockRes, shippedRes] = await Promise.all([
        supabase
          .from("orders")
          .select(
            "id, order_number, status, total_amount, created_at, notes, shipping_city",
          )
          .in("status", ["pending", "paid", "processing"])
          .order("created_at", { ascending: true })
          .limit(500),
        supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .lt("stock", 10),
        supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "shipped")
          .gte(
            "updated_at",
            new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
          ),
      ]);

      if (ordersRes.error) throw ordersRes.error;
      if (lowStockRes.error) throw lowStockRes.error;
      if (shippedRes.error) throw shippedRes.error;

      setPendingOrders(ordersRes.data || []);
      setLowStockCount(lowStockRes.count || 0);
      setShippedToday(shippedRes.count || 0);
    } catch (error) {
      logger.error("Error fetching warehouse data", getErrorMessage(error));
      toast.error("Failed to load warehouse data");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrdersOnly = useCallback(async () => {
    try {
      const [ordersRes, shippedRes] = await Promise.all([
        supabase
          .from("orders")
          .select(
            "id, order_number, status, total_amount, created_at, notes, shipping_city",
          )
          .in("status", ["pending", "paid", "processing"])
          .order("created_at", { ascending: true })
          .limit(500),
        supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "shipped")
          .gte(
            "updated_at",
            new Date(new Date().setHours(0, 0, 0, 0)).toISOString(),
          ),
      ]);
      if (ordersRes.error) throw ordersRes.error;
      if (shippedRes.error) throw shippedRes.error;
      setPendingOrders(ordersRes.data || []);
      setShippedToday(shippedRes.count || 0);
    } catch (error) {
      logger.error("Error refreshing orders", getErrorMessage(error));
    }
  }, []);

  const fetchProductsOnly = useCallback(async () => {
    try {
      const lowStockRes = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .lt("stock", 10);
      if (lowStockRes.error) throw lowStockRes.error;
      setLowStockCount(lowStockRes.count || 0);
    } catch (error) {
      logger.error("Error refreshing products", getErrorMessage(error));
    }
  }, []);

  useEffect(() => {
    fetchData();

    const ordersChannel = supabase
      .channel("warehouse_orders")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        fetchOrdersOnly,
      )
      .subscribe();

    const productsChannel = supabase
      .channel("warehouse_products")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        fetchProductsOnly,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(ordersChannel);
      supabase.removeChannel(productsChannel);
    };
  }, [fetchData, fetchOrdersOnly, fetchProductsOnly]);

  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 2) {
      setSearchResults([]);
      return;
    }

    const runSearch = async () => {
      setSearching(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select("id, name, category, stock, price, image_url")
          .ilike("name", `%${debouncedSearch}%`)
          .order("name")
          .limit(20);

        if (error) throw error;
        setSearchResults(data || []);
      } catch (error) {
        toast.error("Search failed: " + getErrorMessage(error));
      } finally {
        setSearching(false);
      }
    };

    runSearch();
  }, [debouncedSearch]);

  const handleMarkShipped = async (orderId: string, currentStatus: string) => {
    if (!user?.id) return;
    try {
      // Assign the courier first so we never leave a shipped order without one;
      // ship through the canonical RPC (atomic stock + tracking + timestamp).
      const { error: assignError } = await supabase
        .from("delivery_assignments")
        .insert({
          order_id: orderId,
          assigned_at: new Date().toISOString(),
          status: "pending_pickup",
          delivery_user_id: user.id,
        });

      if (assignError) throw assignError;

      const result = await transitionOrder(orderId, "shipped", currentStatus);

      if (!result.success) {
        // Roll back the assignment so it doesn't linger on an unshipped order.
        await supabase
          .from("delivery_assignments")
          .delete()
          .eq("order_id", orderId);
        throw new Error(result.error_message ?? "Failed to ship the order");
      }

      toast.success("Order marked as Shipped and assigned for delivery");
      fetchData();
    } catch (error) {
      toast.error("Failed to update order: " + getErrorMessage(error));
    }
  };

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-2 gap-8">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            Warehouse Operations
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage packing queue and inventory
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchData}
          className="rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-amber-500/10 border-amber-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/10 text-amber-500 rounded-lg">
                <ClipboardList className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-amber-700">
                  Pending Packing
                </p>
                <h3 className="text-3xl font-bold text-amber-900">
                  {pendingOrders.length}
                </h3>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-rose-500/10 border-rose-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-rose-500/10 text-rose-500 rounded-lg">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-rose-700">
                  Low Stock Items
                </p>
                <h3 className="text-3xl font-bold text-rose-900">
                  {lowStockCount}
                </h3>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-emerald-500/10 border-emerald-500/20">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-lg">
                <Package className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-700">
                  Shipped Today
                </p>
                <h3 className="text-3xl font-bold text-emerald-900">
                  {shippedToday}
                </h3>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Packing Queue */}
        <Card>
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>Packing Queue</span>
              <Badge
                variant={pendingOrders.length > 5 ? "destructive" : "secondary"}
              >
                {pendingOrders.length > 0
                  ? `${pendingOrders.length} pending`
                  : "All clear"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y">
              {pendingOrders.length > 0 ? (
                pendingOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 bg-amber-500/10 rounded-xl flex items-center justify-center font-bold text-amber-500 text-sm shrink-0">
                        <Package className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">
                          {order.order_number || `#${order.id.substring(0, 8)}`}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(order.created_at), "MMM dd, h:mm a")}{" "}
                          · {formatCurrency(order.total_amount)} ·{" "}
                          <span className="capitalize">
                            {order.shipping_city || "—"}
                          </span>
                        </p>
                        {order.notes && (
                          <p className="text-xs text-amber-600 mt-0.5 italic">
                            "{order.notes}"
                          </p>
                        )}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      className="bg-amber-600 hover:bg-amber-700 text-white shrink-0 ml-3"
                      onClick={() => handleMarkShipped(order.id, order.status)}
                    >
                      Ship <ArrowRight className="ml-1 h-3 w-3" />
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-14 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-3 text-emerald-500 opacity-70" />
                  <p className="font-medium">Queue is clear</p>
                  <p className="text-sm mt-1">No orders awaiting packing</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Inventory Search */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Barcode className="h-5 w-5 text-amber-600" />
              Inventory Lookup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <SearchInput
              placeholder="Search product name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => {
                setSearchQuery("");
                setSearchResults([]);
              }}
            />

            {searching ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : searchResults.length > 0 ? (
              <div className="divide-y rounded-lg border overflow-hidden">
                {searchResults.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-3 hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="h-9 w-9 rounded-lg object-cover shrink-0"
                          loading="lazy"
                        />
                      ) : (
                        <div className="h-9 w-9 rounded-lg bg-muted flex items-center justify-center shrink-0">
                          <Package className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground capitalize">
                          {product.category}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-bold">
                        {formatCurrency(product.price)}
                      </p>
                      {product.stock === 0 ? (
                        <Badge
                          variant="destructive"
                          className="text-[10px] px-1.5"
                        >
                          Out of Stock
                        </Badge>
                      ) : product.stock < 10 ? (
                        <Badge className="text-[10px] px-1.5 bg-amber-500/10 text-amber-500 hover:bg-amber-500/10 border-0">
                          {product.stock} left
                        </Badge>
                      ) : (
                        <Badge className="text-[10px] px-1.5 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/10 border-0">
                          {product.stock} in stock
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : debouncedSearch.length >= 2 ? (
              <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-xl">
                <Package className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">
                  No products found for "{debouncedSearch}"
                </p>
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-xl">
                <Barcode className="h-10 w-10 mx-auto mb-2 opacity-20" />
                <p className="text-sm">Type at least 2 characters to search</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default WarehouseDashboard;
