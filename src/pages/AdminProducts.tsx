// src/pages/AdminProducts.tsx
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Plus, Edit, Trash2, X, ChevronDown, Loader2, Upload, Download, Eye, EyeOff, Package2, Star, Sparkles } from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatCurrency, getErrorMessage } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/layouts/AdminLayout";
import { TableSkeleton } from "@/components/admin/TableSkeleton";
import { ProductDialog } from "@/components/admin/ProductDialog";
import { useRealtimeInventory } from "@/hooks/useRealtimeInventory";
import { parseCSV, importProducts } from "@/lib/csvImport";
import { LuxurySelect } from "@/components/ui/LuxurySelect";

type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  sale_price: number | null;
  category: string;
  stock: number;
  image_url: string | null;
  // Derived flags from is_featured / is_new_arrival in DB
  is_featured: boolean;
  is_new_arrival: boolean;
  stripe_enabled: boolean;
  created_at: string;
};

type Category = { id: string; name: string; slug: string };

type Filters = {
  search: string;
  category: string;
  priceRange: string;
  stockLevel: string;
  sortBy: string;
};

const AdminProducts = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // UI state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStockDialogOpen, setBulkStockDialogOpen] = useState(false);
  const [bulkStockValue, setBulkStockValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Filter state
  const [filters, setFilters] = useState<Filters>({
    search: "",
    category: "all",
    priceRange: "all",
    stockLevel: "all",
    sortBy: "newest",
  });

  // Fetch categories (static, small)
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase.from("categories").select("id, name, slug").order("name");
      return data || [];
    },
  });

  // Main products query (server-side)
  const {
    data: queryData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["products", currentPage, filters],
    queryFn: async (): Promise<{ products: Product[]; total: number }> => {
      let q = supabase
        .from("products")
        .select("*", { count: "exact" });

      if (filters.search) {
        q = q.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
      }

      if (filters.category !== "all") {
        q = q.eq("category", filters.category);
      }

      // Price range
      if (filters.priceRange !== "all") {
        const [min, max] = filters.priceRange.split("-").map(Number);
        if (max) q = q.gte("price", min).lt("price", max);
        else q = q.gte("price", min);
      }

      // Stock
      if (filters.stockLevel === "in-stock") q = q.gt("stock", 0);
      if (filters.stockLevel === "low-stock") q = q.gt("stock", 0).lte("stock", 50);
      if (filters.stockLevel === "out-of-stock") q = q.eq("stock", 0);

      // Sort
      const [field, direction] = filters.sortBy.includes("price")
        ? ["price", filters.sortBy === "price-high" ? false : true]
        : filters.sortBy.includes("stock")
          ? ["stock", filters.sortBy === "stock-high" ? false : true]
          : ["created_at", filters.sortBy === "newest" ? false : true];

      q = q.order(field, { ascending: direction });

      // Pagination
      const from = (currentPage - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;
      q = q.range(from, to);

      const { data, error, count } = await q;
      if (error) throw error;

      type ProductRow = {
        id: string;
        name: string;
        description: string | null;
        price: number | string;
        sale_price: number | string | null;
        category: string | null;
        stock: number;
        image_url: string | null;
        is_featured?: boolean | null;
        is_new_arrival?: boolean | null;
        stripe_enabled?: boolean | null;
        created_at: string;
      };
      const products: Product[] = ((data || []) as ProductRow[]).map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: Number(item.price),
        sale_price: item.sale_price == null ? null : Number(item.sale_price),
        category: item.category ?? "",
        stock: item.stock,
        image_url: item.image_url,
        is_featured: item.is_featured ?? false,
        is_new_arrival: item.is_new_arrival ?? false,
        stripe_enabled: item.stripe_enabled ?? false,
        created_at: item.created_at,
      }));

      return {
        products,
        total: count || 0,
      };
    },
  });

  const products = queryData?.products || [];
  const totalPages = Math.ceil((queryData?.total || 0) / itemsPerPage);

  // Enable realtime sync
  useRealtimeInventory();

  // Optimistic update helper — patches products in the query cache
  const updateCachedProducts = (updater: (products: Product[]) => Product[]) => {
    queryClient.setQueryData(
      ["products", currentPage, filters],
      (old: { products: Product[]; total: number } | undefined) => {
        if (!old) return old;
        return { ...old, products: updater(old.products) };
      },
    );
  };

  const productsQueryKey = ["products", currentPage, filters];

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: productsQueryKey });
      const previous = queryClient.getQueryData(productsQueryKey);
      updateCachedProducts((products) => products.filter((p) => p.id !== id));
      return { previous };
    },
    onSuccess: () => toast({ title: "Product deleted" }),
    onError: (_err, _id, context) => {
      if (context?.previous) queryClient.setQueryData(productsQueryKey, context.previous);
      toast({ title: "Failed to delete", variant: "destructive" });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["products"] }),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from("products").delete().in("id", ids);
      if (error) throw error;
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: productsQueryKey });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      updateCachedProducts((products) => products.filter((p) => !idSet.has(p.id)));
      return { previous };
    },
    onSuccess: (_data, ids) => toast({ title: `${ids.length} products deleted` }),
    onError: (_err, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(productsQueryKey, context.previous);
      toast({ title: "Failed to delete", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
    },
  });

  const bulkToggleFeaturedMutation = useMutation({
    mutationFn: async ({ ids, value }: { ids: string[]; value: boolean }) => {
      const { error } = await supabase.from("products").update({ is_featured: value }).in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, value }) => {
      await queryClient.cancelQueries({ queryKey: productsQueryKey });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      updateCachedProducts((products) =>
        products.map((p) => (idSet.has(p.id) ? { ...p, is_featured: value } : p)),
      );
      return { previous };
    },
    onSuccess: (_data, { ids, value }) => toast({ title: `${ids.length} products ${value ? "featured" : "unfeatured"}` }),
    onError: (_err, _params, context) => {
      if (context?.previous) queryClient.setQueryData(productsQueryKey, context.previous);
      toast({ title: "Failed to update", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
    },
  });

  const bulkToggleNewArrivalMutation = useMutation({
    mutationFn: async ({ ids, value }: { ids: string[]; value: boolean }) => {
      const { error } = await supabase.from("products").update({ is_new_arrival: value }).in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, value }) => {
      await queryClient.cancelQueries({ queryKey: productsQueryKey });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      updateCachedProducts((products) =>
        products.map((p) => (idSet.has(p.id) ? { ...p, is_new_arrival: value } : p)),
      );
      return { previous };
    },
    onSuccess: (_data, { ids, value }) => toast({ title: `${ids.length} products marked as ${value ? "new arrivals" : "regular"}` }),
    onError: (_err, _params, context) => {
      if (context?.previous) queryClient.setQueryData(productsQueryKey, context.previous);
      toast({ title: "Failed to update", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
    },
  });

  const bulkStockMutation = useMutation({
    mutationFn: async ({ ids, stock }: { ids: string[]; stock: number }) => {
      const { error } = await supabase.from("products").update({ stock }).in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, stock }) => {
      await queryClient.cancelQueries({ queryKey: productsQueryKey });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      updateCachedProducts((products) =>
        products.map((p) => (idSet.has(p.id) ? { ...p, stock } : p)),
      );
      return { previous };
    },
    onSuccess: (_data, { ids }) => toast({ title: `Stock updated for ${ids.length} products` }),
    onError: (_err, _params, context) => {
      if (context?.previous) queryClient.setQueryData(productsQueryKey, context.previous);
      toast({ title: "Failed to update stock", variant: "destructive" });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      setSelectedIds([]);
      setBulkStockDialogOpen(false);
      setBulkStockValue("");
    },
  });

  const handleAdd = () => {
    setSelectedProduct(null);
    setDialogOpen(true);
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setDialogOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setProductToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    bulkDeleteMutation.mutate(selectedIds);
  };

  const handleBulkStock = () => {
    const stock = parseInt(bulkStockValue);
    if (isNaN(stock) || stock < 0) {
      toast({ title: "Invalid stock value", variant: "destructive" });
      return;
    }
    bulkStockMutation.mutate({ ids: selectedIds, stock });
  };

  const handleExportCSV = () => {
    if (products.length === 0) return;
    const headers = ["ID", "Name", "Description", "Category", "Price", "Sale Price", "Stock", "Featured", "New Arrival"];
    const rows = products.map((p) => [
      p.id,
      p.name,
      p.description || "",
      p.category,
      p.price,
      p.sale_price || "",
      p.stock,
      p.is_featured ? "Yes" : "No",
      p.is_new_arrival ? "Yes" : "No",
    ]);
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV exported" });
  };

  const handleDownloadTemplate = () => {
    const headers = ["Name", "Description", "Category", "Price", "Sale_Price", "Stock", "Is_Featured", "Is_New_Arrival", "Stripe_Enabled"];
    const example = [
      "Premium Silk Dress",
      "Elegant silk dress perfect for formal occasions",
      "dresses",
      "12500",
      "10000",
      "50",
      "Yes",
      "Yes",
      "Yes",
    ];
    const csv = [headers, example].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Template downloaded" });
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const products = parseCSV(text);
        
        toast({ title: "Importing...", description: `Processing ${products.length} products` });
        
        const { success, failed } = await importProducts(products);
        
        queryClient.invalidateQueries({ queryKey: ["products"] });
        
        if (failed > 0) {
          toast({
            title: "Import completed with errors",
            description: `${success} imported, ${failed} failed`,
            variant: "destructive",
          });
        } else {
          toast({ title: "Import successful", description: `${success} products imported` });
        }
      } catch (err) {
        toast({
          title: "Import failed",
          description: getErrorMessage(err, "Failed to import CSV"),
          variant: "destructive",
        });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  // Reset page when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [filters]);

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 py-8">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem><BreadcrumbLink asChild><Link to="/admin">Admin</Link></BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>Products</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">Products</h1>
            <p className="text-muted-foreground">
              {queryData ? `${queryData.total} products` : "Loading..."}
            </p>
          </div>
          <div className="flex gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Upload className="mr-2 h-4 w-4" /> Import <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={handleDownloadTemplate}>
                  <Download className="mr-2 h-4 w-4" /> Download Template
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => document.getElementById("csv-import")?.click()}>
                  <Upload className="mr-2 h-4 w-4" /> Upload CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <input type="file" accept=".csv" onChange={handleImportCSV} className="hidden" id="csv-import" />
            <Button variant="outline" onClick={handleExportCSV} disabled={products.length === 0}>
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <Button onClick={handleAdd} className="bg-gradient-to-r from-amber-500 to-orange-600">
              <Plus className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </div>
        </div>

        {/* Bulk Actions */}
        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 bg-amber-600 text-white rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <span className="font-semibold">{selectedIds.length} selected</span>
                <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])} className="text-white hover:bg-white/10">
                  <X className="mr-2 h-4 w-4" /> Clear
                </Button>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="sm">
                    Bulk Actions <ChevronDown className="ml-2 h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Visibility</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => bulkToggleFeaturedMutation.mutate({ ids: selectedIds, value: true })}>
                    <Eye className="mr-2 h-4 w-4" /> Mark as Featured
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => bulkToggleFeaturedMutation.mutate({ ids: selectedIds, value: false })}>
                    <EyeOff className="mr-2 h-4 w-4" /> Unmark Featured
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>New Arrivals</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => bulkToggleNewArrivalMutation.mutate({ ids: selectedIds, value: true })}>
                    <Plus className="mr-2 h-4 w-4" /> Mark as New Arrival
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => bulkToggleNewArrivalMutation.mutate({ ids: selectedIds, value: false })}>
                    <X className="mr-2 h-4 w-4" /> Unmark New Arrival
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Inventory</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => setBulkStockDialogOpen(true)}>
                    <Package2 className="mr-2 h-4 w-4" /> Set Stock Level
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={handleBulkDelete}>
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Selected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filters */}
        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <SearchInput
                placeholder="Search products..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                onClear={() => setFilters({ ...filters, search: "" })}
                containerClassName="w-full"
              />
            </div>

            <LuxurySelect
              value={filters.category}
              onValueChange={(value) => setFilters({ ...filters, category: value })}
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c) => ({ value: c.slug, label: c.name })),
              ]}
              width="w-full"
            />

            <LuxurySelect
              value={filters.priceRange}
              onValueChange={(value) => setFilters({ ...filters, priceRange: value })}
              options={[
                { value: "all", label: "All Prices" },
                { value: "0-500", label: `Under ${formatCurrency(500)}` },
                { value: "500-1000", label: `${formatCurrency(500)} - ${formatCurrency(1000)}` },
                { value: "1000-3000", label: `${formatCurrency(1000)} - ${formatCurrency(3000)}` },
                { value: "3000-10000", label: `${formatCurrency(3000)} - ${formatCurrency(10000)}` },
                { value: "10000+", label: `${formatCurrency(10000)}+` },
              ]}
              width="w-full"
            />

            <LuxurySelect
              value={filters.stockLevel}
              onValueChange={(value) => setFilters({ ...filters, stockLevel: value })}
              options={[
                { value: "all", label: "All Stock" },
                { value: "in-stock", label: "In Stock" },
                { value: "low-stock", label: "Low Stock (≤50)" },
                { value: "out-of-stock", label: "Out of Stock" },
              ]}
              width="w-full"
            />

            <LuxurySelect
              value={filters.sortBy}
              onValueChange={(value) => setFilters({ ...filters, sortBy: value })}
              options={[
                { value: "newest", label: "Newest" },
                { value: "oldest", label: "Oldest" },
                { value: "price-low", label: "Price: Low to High" },
                { value: "price-high", label: "Price: High to Low" },
                { value: "stock-low", label: "Stock: Low to High" },
                { value: "stock-high", label: "Stock: High to Low" },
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
                    <th className="w-12 p-4"><Checkbox checked={selectedIds.length === products.length && products.length > 0} onCheckedChange={() => setSelectedIds(selectedIds.length === products.length ? [] : products.map(p => p.id))} /></th>
                    <th className="text-left p-4 font-medium">Product</th>
                    <th className="text-left p-4 font-medium">Category</th>
                    <th className="text-left p-4 font-medium">Price</th>
                    <th className="text-left p-4 font-medium">Stock</th>
                    <th className="text-right p-4 font-medium pr-8">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-12 text-muted-foreground">No products found</td></tr>
                  ) : (
                    products.map((product) => (
                      <tr key={product.id} className="border-t hover:bg-muted/50">
                        <td className="p-4"><Checkbox checked={selectedIds.includes(product.id)} onCheckedChange={() => setSelectedIds(prev => prev.includes(product.id) ? prev.filter(i => i !== product.id) : [...prev, product.id])} /></td>
                        <td className="p-4">
                          <div className="flex items-center gap-4">
                            <img src={product.image_url || "/placeholder.svg"} alt={product.name} className="w-12 h-12 rounded-lg object-cover border" />
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-medium">{product.name}</p>
                                {product.is_featured && (
                                  <Badge variant="default" className="bg-amber-500 text-white">
                                    <Star className="h-3 w-3 mr-1" /> Featured
                                  </Badge>
                                )}
                                {product.is_new_arrival && (
                                  <Badge variant="default" className="bg-emerald-500 text-white">
                                    <Sparkles className="h-3 w-3 mr-1" /> New
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{product.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4"><Badge variant="secondary">{product.category}</Badge></td>
                        <td className="p-4">
                          {product.sale_price ? (
                            <div>
                              <span className="line-through text-muted-foreground">{formatCurrency(product.price)}</span>
                              <span className="font-semibold ml-2 text-emerald-600">{formatCurrency(product.sale_price)}</span>
                            </div>
                          ) : (
                            <span className="font-semibold">{formatCurrency(product.price)}</span>
                          )}
                        </td>
                        <td className="p-4">
                          <Badge variant={product.stock > 20 ? "default" : product.stock > 0 ? "secondary" : "destructive"}>
                            {product.stock} in stock
                          </Badge>
                        </td>
                        <td className="p-4 text-right pr-8">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(product)}><Edit className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => handleDeleteClick(product.id)}><Trash2 className="h-4 w-4" /></Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-8">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" disabled={currentPage === 1} onClick={() => setCurrentPage(p => p - 1)}>Previous</Button>
              <Button variant="outline" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => p + 1)}>Next</Button>
            </div>
          </div>
        )}

        {/* Dialogs */}
        <ProductDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          product={selectedProduct}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ["products"] })}
        />

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Product?</AlertDialogTitle>
              <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (productToDelete) deleteMutation.mutate(productToDelete);
                  setDeleteDialogOpen(false);
                }}
                className="bg-destructive"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={bulkStockDialogOpen} onOpenChange={setBulkStockDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Set Stock Level</AlertDialogTitle>
              <AlertDialogDescription>
                Set the same stock level for {selectedIds.length} selected product{selectedIds.length > 1 ? "s" : ""}.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="py-4">
              <Input
                type="number"
                min="0"
                placeholder="Enter stock quantity"
                value={bulkStockValue}
                onChange={(e) => setBulkStockValue(e.target.value)}
              />
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleBulkStock} className="bg-amber-600">
                Update Stock
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default AdminProducts;