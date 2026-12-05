"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import {
  Package,
  Tag,
  AlertTriangle,
  TrendingUp,
  RefreshCw,
  Edit,
  Loader2,
  CheckCircle,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { formatCurrency, getErrorMessage } from "@/shared/lib/utils";
import { toast } from "sonner";
import { motion } from "framer-motion";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  sale_price: number | null;
  stock: number;
  image_url: string | null;
  is_featured: boolean | null;
}

interface CategoryCount {
  category: string;
  count: number;
}

const ProductManagerDashboard = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "low" | "out" | "featured">(
    "all",
  );
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editSalePrice, setEditSalePrice] = useState("");
  const [editStock, setEditStock] = useState("");
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<CategoryCount[]>([]);

  const fetchProducts = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select(
          "id, name, category, price, sale_price, stock, image_url, is_featured",
        )
        .order("name")
        .limit(500);

      if (error) throw error;
      setProducts(
        (data || []).map((p) => ({
          ...p,
          is_featured: p.is_featured || false,
        })),
      );

      const catMap: Record<string, number> = {};
      for (const p of data || []) {
        catMap[p.category] = (catMap[p.category] || 0) + 1;
      }
      setCategories(
        Object.entries(catMap)
          .map(([category, count]) => ({ category, count }))
          .sort((a, b) => b.count - a.count),
      );
    } catch (error) {
      toast.error("Failed to load products: " + getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();

    const channel = supabase
      .channel("pm_products")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        fetchProducts,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchProducts]);

  const openEditor = (product: Product) => {
    setEditingProduct(product);
    setEditPrice(String(product.price));
    setEditSalePrice(product.sale_price ? String(product.sale_price) : "");
    setEditStock(String(product.stock));
  };

  const handleSave = async () => {
    if (!editingProduct) return;
    setSaving(true);
    try {
      const price = parseFloat(editPrice);
      const salePrice = editSalePrice ? parseFloat(editSalePrice) : null;
      const parsedStock = parseInt(editStock, 10);
      if (isNaN(parsedStock) || parsedStock < 0) {
        toast.error("Enter a valid stock number");
        return;
      }
      const stock = parsedStock;

      if (isNaN(price) || price < 0) throw new Error("Invalid price");
      if (salePrice !== null && (isNaN(salePrice) || salePrice < 0))
        throw new Error("Invalid sale price");

      const { error } = await supabase
        .from("products")
        .update({ price, sale_price: salePrice, stock })
        .eq("id", editingProduct.id);

      if (error) throw error;
      toast.success(`"${editingProduct.name}" updated`);
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      toast.error("Save failed: " + getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const toggleFeatured = async (product: Product) => {
    try {
      const { error } = await supabase
        .from("products")
        .update({ is_featured: !product.is_featured })
        .eq("id", product.id);

      if (error) throw error;
      toast.success(
        product.is_featured ? "Removed from featured" : "Added to featured",
      );
      fetchProducts();
    } catch (error) {
      toast.error("Failed: " + getErrorMessage(error));
    }
  };

  const totalProducts = products.length;
  const lowStockCount = products.filter(
    (p) => p.stock > 0 && p.stock < 10,
  ).length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const featuredCount = products.filter((p) => p.is_featured).length;
  const onSaleCount = products.filter(
    (p) => p.sale_price && p.sale_price < p.price,
  ).length;

  const filteredProducts = products.filter((p) => {
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "all" ||
      (filter === "low" && p.stock > 0 && p.stock < 10) ||
      (filter === "out" && p.stock === 0) ||
      (filter === "featured" && p.is_featured);
    return matchSearch && matchFilter;
  });

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-7xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Product Manager</h1>
          <p className="text-muted-foreground mt-1">
            Manage pricing, stock, and featured listings
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchProducts}
          className="rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          {
            label: "Total Products",
            value: totalProducts,
            icon: Package,
            color: "text-foreground",
            bg: "bg-muted",
            active: filter === "all",
            onClick: () => setFilter("all"),
          },
          {
            label: "Low Stock",
            value: lowStockCount,
            icon: AlertTriangle,
            color: "text-amber-700",
            bg: "bg-amber-500/10",
            active: filter === "low",
            onClick: () => setFilter("low"),
          },
          {
            label: "Out of Stock",
            value: outOfStockCount,
            icon: AlertTriangle,
            color: "text-rose-700",
            bg: "bg-rose-500/10",
            active: filter === "out",
            onClick: () => setFilter("out"),
          },
          {
            label: "Featured",
            value: featuredCount,
            icon: TrendingUp,
            color: "text-amber-700",
            bg: "bg-amber-500/10",
            active: filter === "featured",
            onClick: () => setFilter("featured"),
          },
          {
            label: "On Sale",
            value: onSaleCount,
            icon: Tag,
            color: "text-emerald-700",
            bg: "bg-emerald-500/10",
            active: false,
            onClick: () => {},
          },
        ].map((stat) => (
          <Card
            key={stat.label}
            className={`cursor-pointer transition-all hover:shadow-md ${
              stat.active ? "ring-2 ring-amber-500" : ""
            }`}
            onClick={stat.onClick}
          >
            <CardContent className="p-4">
              <div
                className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}
              >
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {stat.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-4 gap-6">
        {/* Categories Sidebar */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Tag className="h-4 w-4 text-amber-600" />
              Categories
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {categories.map(({ category, count }) => (
              <div key={category} className="flex items-center justify-between">
                <span className="text-sm capitalize text-muted-foreground">
                  {category}
                </span>
                <Badge variant="secondary" className="text-xs">
                  {count}
                </Badge>
              </div>
            ))}
            {categories.length === 0 && (
              <p className="text-xs text-muted-foreground text-center py-4">
                No categories
              </p>
            )}
          </CardContent>
        </Card>

        {/* Product Table */}
        <div className="lg:col-span-3 space-y-4">
          <SearchInput
            placeholder="Search product name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onClear={() => setSearch("")}
          />

          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Sale Price</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Featured</TableHead>
                      <TableHead className="text-right">Edit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredProducts.length > 0 ? (
                      filteredProducts.map((product) => (
                        <TableRow key={product.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              {product.image_url ? (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="h-10 w-10 rounded-lg object-cover"
                                  loading="lazy"
                                />
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                  <Package className="h-4 w-4 text-muted-foreground" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-sm leading-tight">
                                  {product.name}
                                </p>
                                <p className="text-xs text-muted-foreground capitalize">
                                  {product.category}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            {formatCurrency(product.price)}
                          </TableCell>
                          <TableCell>
                            {product.sale_price ? (
                              <span className="text-emerald-600 font-medium">
                                {formatCurrency(product.sale_price)}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-sm">
                                —
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            {product.stock === 0 ? (
                              <Badge variant="destructive" className="text-xs">
                                Out
                              </Badge>
                            ) : product.stock < 10 ? (
                              <Badge className="text-xs bg-amber-500/10 text-amber-500 hover:bg-amber-500/10 border-0">
                                {product.stock} left
                              </Badge>
                            ) : (
                              <span className="text-sm font-medium">
                                {product.stock}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              className={`h-7 px-2 text-xs ${product.is_featured ? "text-amber-600" : "text-muted-foreground"}`}
                              onClick={() => toggleFeatured(product)}
                            >
                              {product.is_featured ? (
                                <>
                                  <CheckCircle className="h-3.5 w-3.5 mr-1" />{" "}
                                  Featured
                                </>
                              ) : (
                                "+ Feature"
                              )}
                            </Button>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8"
                              onClick={() => openEditor(product)}
                            >
                              <Edit className="h-3.5 w-3.5 mr-1" />
                              Edit
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-12 text-muted-foreground"
                        >
                          <Package className="h-10 w-10 mx-auto mb-2 opacity-20" />
                          No products found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog
        open={!!editingProduct}
        onOpenChange={() => setEditingProduct(null)}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-muted-foreground">
                {editingProduct.name}
              </p>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Price (PKR)</Label>
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Sale Price (PKR) — leave blank to remove</Label>
                  <Input
                    type="number"
                    min={0}
                    step={0.01}
                    placeholder="No sale"
                    value={editSalePrice}
                    onChange={(e) => setEditSalePrice(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Stock Quantity</Label>
                  <Input
                    type="number"
                    min={0}
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingProduct(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default ProductManagerDashboard;
