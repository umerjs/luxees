"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { Alert, AlertDescription } from "@/shared/ui/alert";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Plus, Minus, AlertTriangle, Package } from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { formatCurrency } from "@/shared/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import AdminLayout from "@/app/layouts/AdminLayout";
import { TableSkeleton } from "@/features/admin/components/TableSkeleton";
import { useRealtimeInventory } from "@/features/products/hooks/useRealtimeInventory";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";

type InventoryItem = {
  id: string;
  name: string;
  category: string;
  stock: number;
  price: number;
  image_url: string | null;
};

const LOW_STOCK_THRESHOLD = 20;

const AdminInventory = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<"all" | "low" | "out">("all");
  const [localStock, setLocalStock] = useState<Record<string, string>>({});
  const debounceRefs = useRef<Record<string, ReturnType<typeof setTimeout>>>(
    {},
  );

  // Main inventory query
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin-inventory", search, stockFilter],
    queryFn: async () => {
      let q = supabase
        .from("products")
        .select("id, name, category, stock, price, image_url");

      if (search) {
        q = q.or(`name.ilike.%${search}%,category.ilike.%${search}%`);
      }

      if (stockFilter === "low") {
        q = q.gt("stock", 0).lte("stock", LOW_STOCK_THRESHOLD);
      } else if (stockFilter === "out") {
        q = q.eq("stock", 0);
      }

      q = q.order("stock", { ascending: true }).limit(500);

      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as InventoryItem[];
    },
  });

  // Realtime subscription
  useRealtimeInventory();

  // Stock adjustment mutation with optimistic update
  const adjustStockMutation = useMutation({
    mutationFn: async ({
      productId,
      change,
      reason,
    }: {
      productId: string;
      change: number;
      reason: string;
    }) => {
      const { data, error } = await supabase.functions.invoke(
        "admin-inventory",
        {
          body: { productId, change, reason },
        },
      );
      if (error) throw error;
      return data;
    },
    onMutate: async ({ productId, change }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["admin-inventory"] });

      // Snapshot previous value
      const previous = queryClient.getQueryData<InventoryItem[]>([
        "admin-inventory",
        search,
        stockFilter,
      ]);

      // Optimistically update
      queryClient.setQueryData<InventoryItem[]>(
        ["admin-inventory", search, stockFilter],
        (old) =>
          old?.map((item) =>
            item.id === productId
              ? { ...item, stock: Math.max(0, item.stock + change) }
              : item,
          ),
      );

      return { previous };
    },
    onError: (err, _, context) => {
      // Rollback on error
      if (context?.previous) {
        queryClient.setQueryData(
          ["admin-inventory", search, stockFilter],
          context.previous,
        );
      }
      toast.error("Failed to update stock", { description: String(err) });
    },
    onSuccess: () => {
      toast("Stock updated");
      queryClient.invalidateQueries({ queryKey: ["admin-inventory"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  const handleQuickAdjust = (productId: string, change: number) => {
    adjustStockMutation.mutate({
      productId,
      change,
      reason: "Quick adjustment",
    });
  };

  const handleDirectInput = (
    productId: string,
    rawValue: string,
    currentStock: number,
  ) => {
    setLocalStock((prev) => ({ ...prev, [productId]: rawValue }));
    if (debounceRefs.current[productId])
      clearTimeout(debounceRefs.current[productId]);
    const parsed = parseInt(rawValue, 10) || 0;
    const change = parsed - currentStock;
    if (change !== 0) {
      debounceRefs.current[productId] = setTimeout(() => {
        adjustStockMutation.mutate({
          productId,
          change,
          reason: "Direct input",
        });
        delete debounceRefs.current[productId];
      }, 300);
    }
  };

  const lowStockCount = items.filter(
    (i) => i.stock > 0 && i.stock <= LOW_STOCK_THRESHOLD,
  ).length;
  const outOfStockCount = items.filter((i) => i.stock === 0).length;

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/admin">Admin</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Inventory</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Inventory Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {items.length} products
            </p>
          </div>
        </div>

        {/* Alerts */}
        <AnimatePresence>
          {lowStockCount > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Alert className="mb-6 border-amber-500 bg-primary/10">
                <AlertTriangle className="h-4 w-4 text-primary" />
                <AlertDescription className="text-amber-800">
                  {lowStockCount} product{lowStockCount > 1 ? "s" : ""} running
                  low on stock (≤{LOW_STOCK_THRESHOLD})
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
          {outOfStockCount > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <Alert className="mb-6 border-red-500 bg-red-500/10">
                <Package className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">
                  {outOfStockCount} product{outOfStockCount > 1 ? "s" : ""} out
                  of stock
                </AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filters */}
        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SearchInput
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              containerClassName="w-full"
            />
            <LuxurySelect
              value={stockFilter}
              onValueChange={(value) =>
                setStockFilter(value as "all" | "low" | "out")
              }
              options={[
                { value: "all", label: "All Stock Levels" },
                { value: "low", label: `Low Stock (≤${LOW_STOCK_THRESHOLD})` },
                { value: "out", label: "Out of Stock" },
              ]}
              width="w-full"
            />
          </div>
        </Card>

        {/* Table */}
        {isLoading ? (
          <TableSkeleton rows={10} />
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-4 font-medium">Product</th>
                    <th className="text-left p-4 font-medium">Category</th>
                    <th className="text-left p-4 font-medium">Price</th>
                    <th className="text-left p-4 font-medium">Stock</th>
                    <th className="text-right p-4 font-medium pr-8">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="text-center py-12 text-muted-foreground"
                      >
                        No products found
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id} className="border-t hover:bg-muted/50">
                        <td className="p-4">
                          <div className="flex items-center gap-4">
                            <img
                              src={item.image_url || "/placeholder.svg"}
                              alt={item.name}
                              className="w-12 h-12 rounded-lg object-cover border"
                            />
                            <div>
                              <p className="font-medium">{item.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {item.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge variant="secondary">{item.category}</Badge>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold">
                            {formatCurrency(item.price)}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min="0"
                              value={localStock[item.id] ?? item.stock}
                              onChange={(e) => {
                                handleDirectInput(
                                  item.id,
                                  e.target.value,
                                  item.stock,
                                );
                              }}
                              onBlur={() => {
                                if (debounceRefs.current[item.id])
                                  clearTimeout(debounceRefs.current[item.id]);
                                const val =
                                  parseInt(localStock[item.id], 10) || 0;
                                const change = val - item.stock;
                                if (change !== 0) {
                                  adjustStockMutation.mutate({
                                    productId: item.id,
                                    change,
                                    reason: "Direct input",
                                  });
                                }
                                setLocalStock((prev) => {
                                  const next = { ...prev };
                                  delete next[item.id];
                                  return next;
                                });
                              }}
                              className="w-20 text-center"
                            />
                            <Badge
                              variant={
                                item.stock === 0
                                  ? "destructive"
                                  : item.stock <= LOW_STOCK_THRESHOLD
                                    ? "secondary"
                                    : "default"
                              }
                            >
                              {item.stock === 0
                                ? "Out"
                                : item.stock <= LOW_STOCK_THRESHOLD
                                  ? "Low"
                                  : "OK"}
                            </Badge>
                          </div>
                        </td>
                        <td className="p-4 text-right pr-8">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleQuickAdjust(item.id, -5)}
                              disabled={item.stock === 0}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleQuickAdjust(item.id, 5)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminInventory;
