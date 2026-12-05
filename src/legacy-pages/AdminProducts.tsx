"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/shared/ui/dropdown-menu";
import { Badge } from "@/shared/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Plus,
  Edit,
  Trash2,
  X,
  ChevronDown,
  Loader2,
  Upload,
  Download,
  Eye,
  EyeOff,
  Package2,
  Star,
  Sparkles,
  RefreshCw,
  AlertCircle,
  ImageIcon,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { formatCurrency, getErrorMessage } from "@/shared/lib/utils";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import AdminLayout from "@/app/layouts/AdminLayout";
import { TableSkeleton } from "@/features/admin/components/TableSkeleton";
import { ProductDialog } from "@/features/admin/components/ProductDialog";
import { useProductRealtime } from "@/features/products/hooks/useProductRealtime";
import {
  useAdminProducts,
  useDeleteProduct,
} from "@/features/admin/hooks/useAdminProducts";
import { useSetMainImage } from "@/features/admin/hooks/useAdminProducts";
import { parseCSV, importProducts } from "@/shared/lib/csvImport";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";
import type { Product } from "@/entities/product/types";

type Category = { id: string; name: string; slug: string };

type Filters = {
  search: string;
  category: string;
  priceRange: string;
  stockLevel: string;
  sortBy: string;
};

const AdminProducts = () => {
  const queryClient = useQueryClient();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStockDialogOpen, setBulkStockDialogOpen] = useState(false);
  const [bulkStockValue, setBulkStockValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [filters, setFilters] = useState<Filters>({
    search: "",
    category: "all",
    priceRange: "all",
    stockLevel: "all",
    sortBy: "newest",
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data } = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("name");
      return data || [];
    },
    staleTime: 10 * 60 * 1000,
  });

  const {
    data: queryData,
    isLoading,
    error,
    refetch,
  } = useAdminProducts(currentPage, itemsPerPage, {
    search: filters.search || undefined,
    category: filters.category !== "all" ? filters.category : undefined,
  });

  const products = queryData?.products || [];

  // ISSUE 3 FIX: Apply client-side filtering for priceRange and stockLevel
  const filteredProducts = products.filter((product) => {
    // Price range filter
    if (filters.priceRange !== "all") {
      const price = product.sale_price || product.price;
      if (filters.priceRange === "0-500" && price > 500) return false;
      if (filters.priceRange === "500-1000" && (price < 500 || price > 1000))
        return false;
      if (filters.priceRange === "1000-3000" && (price < 1000 || price > 3000))
        return false;
      if (
        filters.priceRange === "3000-10000" &&
        (price < 3000 || price > 10000)
      )
        return false;
      if (filters.priceRange === "10000+" && price < 10000) return false;
    }

    // Stock level filter
    if (filters.stockLevel !== "all") {
      if (filters.stockLevel === "in-stock" && product.stock <= 0) return false;
      if (
        filters.stockLevel === "low-stock" &&
        (product.stock > 50 || product.stock <= 0)
      )
        return false;
      if (filters.stockLevel === "out-of-stock" && product.stock > 0)
        return false;
    }

    return true;
  });

  const totalPages = Math.ceil((queryData?.total || 0) / itemsPerPage);

  useProductRealtime();

  const setMainImageMutation = useSetMainImage();

  const deleteMutation = useDeleteProduct();

  const handleSetMainImage = (productId: string, imageId: string) => {
    setMainImageMutation.mutate({ productId, imageId });
  };

  const productsQueryKey = [
    "admin-products",
    currentPage,
    itemsPerPage,
    {
      search: filters.search || undefined,
      category: filters.category !== "all" ? filters.category : undefined,
    },
  ];

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      // Route through the admin-products edge function (same as single delete)
      // so Cloudinary assets are destroyed before the product rows are removed.
      for (const id of ids) {
        const { data, error } = await supabase.functions.invoke(
          "admin-products",
          {
            body: { action: "delete", id },
          },
        );
        if (error || !data?.success) {
          throw new Error(error?.message || "Failed to delete product");
        }
      }
    },
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: ["admin-products"] });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      queryClient.setQueryData(
        productsQueryKey,
        (old: { products: Product[]; total: number } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            products: old.products.filter((p) => !idSet.has(p.id)),
            total: old.total - ids.length,
          };
        },
      );
      return { previous };
    },
    onSuccess: (_data, ids) => toast(`${ids.length} products deleted`),
    onError: (_err, _ids, context) => {
      if (context?.previous)
        queryClient.setQueryData(productsQueryKey, context.previous);
      toast.error("Failed to delete");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setSelectedIds([]);
    },
  });

  const bulkToggleFeaturedMutation = useMutation({
    mutationFn: async ({ ids, value }: { ids: string[]; value: boolean }) => {
      const { error } = await supabase
        .from("products")
        .update({ is_featured: value })
        .in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, value }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-products"] });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      queryClient.setQueryData(
        productsQueryKey,
        (old: { products: Product[]; total: number } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            products: old.products.map((p) =>
              idSet.has(p.id) ? { ...p, is_featured: value } : p,
            ),
          };
        },
      );
      return { previous };
    },
    onSuccess: (_data, { ids, value }) =>
      toast(`${ids.length} products ${value ? "featured" : "unfeatured"}`),
    onError: (_err, _params, context) => {
      if (context?.previous)
        queryClient.setQueryData(productsQueryKey, context.previous);
      toast.error("Failed to update");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setSelectedIds([]);
    },
  });

  const bulkToggleNewArrivalMutation = useMutation({
    mutationFn: async ({ ids, value }: { ids: string[]; value: boolean }) => {
      const { error } = await supabase
        .from("products")
        .update({ is_new_arrival: value })
        .in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, value }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-products"] });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      queryClient.setQueryData(
        productsQueryKey,
        (old: { products: Product[]; total: number } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            products: old.products.map((p) =>
              idSet.has(p.id) ? { ...p, is_new_arrival: value } : p,
            ),
          };
        },
      );
      return { previous };
    },
    onSuccess: (_data, { ids, value }) =>
      toast(
        `${ids.length} products marked as ${value ? "new arrivals" : "regular"}`,
      ),
    onError: (_err, _params, context) => {
      if (context?.previous)
        queryClient.setQueryData(productsQueryKey, context.previous);
      toast.error("Failed to update");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      setSelectedIds([]);
    },
  });

  const bulkStockMutation = useMutation({
    mutationFn: async ({ ids, stock }: { ids: string[]; stock: number }) => {
      const { error } = await supabase
        .from("products")
        .update({ stock })
        .in("id", ids);
      if (error) throw error;
    },
    onMutate: async ({ ids, stock }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-products"] });
      const previous = queryClient.getQueryData(productsQueryKey);
      const idSet = new Set(ids);
      queryClient.setQueryData(
        productsQueryKey,
        (old: { products: Product[]; total: number } | undefined) => {
          if (!old) return old;
          return {
            ...old,
            products: old.products.map((p) =>
              idSet.has(p.id) ? { ...p, stock } : p,
            ),
          };
        },
      );
      return { previous };
    },
    onSuccess: (_data, { ids }) =>
      toast(`Stock updated for ${ids.length} products`),
    onError: (_err, _params, context) => {
      if (context?.previous)
        queryClient.setQueryData(productsQueryKey, context.previous);
      toast.error("Failed to update stock");
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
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
    const stock = parseInt(bulkStockValue, 10);
    if (isNaN(stock) || stock < 0) {
      toast.error("Invalid stock value");
      return;
    }
    bulkStockMutation.mutate({ ids: selectedIds, stock });
  };

  const handleExportCSV = () => {
    if (filteredProducts.length === 0) {
      toast.error("No products to export");
      return;
    }

    // ISSUE 27 FIX: Warn if exporting large dataset
    if (filteredProducts.length > 1000) {
      if (
        !confirm(
          `You are about to export ${filteredProducts.length} products. This may take a moment. Continue?`,
        )
      ) {
        return;
      }
    }

    const headers = [
      "ID",
      "Name",
      "Description",
      "Category",
      "Price",
      "Sale Price",
      "Stock",
      "Featured",
      "New Arrival",
    ];
    const rows = filteredProducts.map((p) => [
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
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("CSV exported");
  };

  const handleDownloadTemplate = () => {
    const headers = [
      "Name",
      "Description",
      "Category",
      "Price",
      "Sale_Price",
      "Stock",
      "Is_Featured",
      "Is_New_Arrival",
      "Stripe_Enabled",
    ];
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
    const csv = [headers, example]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "product-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast("Template downloaded");
  };

  const handleImportCSV = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseCSV(text);
        toast("Importing...", {
          description: `Processing ${parsed.length} products`,
        });
        const { success, failed } = await importProducts(parsed);
        queryClient.invalidateQueries({ queryKey: ["admin-products"] });
        if (failed > 0) {
          toast.error("Import completed with errors", {
            description: `${success} imported, ${failed} failed`,
          });
        } else {
          toast("Import successful", {
            description: `${success} products imported`,
          });
        }
      } catch (err) {
        toast.error("Import failed", {
          description: getErrorMessage(err, "Failed to import CSV"),
        });
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  useEffect(() => {
    const timer = setTimeout(() => setCurrentPage(1), 0);
    return () => clearTimeout(timer);
  }, [filters]);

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
              <BreadcrumbPage>Products</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col md:flex-row justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Products
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {queryData ? `${queryData.total} products` : "Loading..."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Upload className="mr-2 h-4 w-4" /> Import{" "}
                  <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={handleDownloadTemplate}>
                  <Download className="mr-2 h-4 w-4" /> Download Template
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => document.getElementById("csv-import")?.click()}
                >
                  <Upload className="mr-2 h-4 w-4" /> Upload CSV
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <input
              type="file"
              accept=".csv"
              onChange={handleImportCSV}
              className="hidden"
              id="csv-import"
            />
            <Button
              variant="outline"
              onClick={handleExportCSV}
              disabled={filteredProducts.length === 0}
            >
              <Download className="mr-2 h-4 w-4" /> Export CSV
            </Button>
            <Button onClick={handleAdd}>
              <Plus className="mr-2 h-4 w-4" /> Add Product
            </Button>
          </div>
        </div>

        <AnimatePresence>
          {selectedIds.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 bg-amber-600 text-white rounded-2xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <span className="font-semibold">
                  {selectedIds.length} selected
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedIds([])}
                  className="text-white hover:bg-white/10"
                >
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
                  <DropdownMenuItem
                    onClick={() =>
                      bulkToggleFeaturedMutation.mutate({
                        ids: selectedIds,
                        value: true,
                      })
                    }
                  >
                    <Eye className="mr-2 h-4 w-4" /> Mark as Featured
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      bulkToggleFeaturedMutation.mutate({
                        ids: selectedIds,
                        value: false,
                      })
                    }
                  >
                    <EyeOff className="mr-2 h-4 w-4" /> Unmark Featured
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>New Arrivals</DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() =>
                      bulkToggleNewArrivalMutation.mutate({
                        ids: selectedIds,
                        value: true,
                      })
                    }
                  >
                    <Plus className="mr-2 h-4 w-4" /> Mark as New Arrival
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() =>
                      bulkToggleNewArrivalMutation.mutate({
                        ids: selectedIds,
                        value: false,
                      })
                    }
                  >
                    <X className="mr-2 h-4 w-4" /> Unmark New Arrival
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Inventory</DropdownMenuLabel>
                  <DropdownMenuItem
                    onClick={() => setBulkStockDialogOpen(true)}
                  >
                    <Package2 className="mr-2 h-4 w-4" /> Set Stock Level
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive"
                    onClick={handleBulkDelete}
                  >
                    <Trash2 className="mr-2 h-4 w-4" /> Delete Selected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </motion.div>
          )}
        </AnimatePresence>

        <Card className="p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <SearchInput
                placeholder="Search products..."
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
                onClear={() => setFilters({ ...filters, search: "" })}
                containerClassName="w-full"
              />
            </div>

            <LuxurySelect
              value={filters.category}
              onValueChange={(value) =>
                setFilters({ ...filters, category: value })
              }
              options={[
                { value: "all", label: "All Categories" },
                ...categories.map((c: Category) => ({
                  value: c.slug,
                  label: c.name,
                })),
              ]}
              width="w-full"
            />

            <LuxurySelect
              value={filters.priceRange}
              onValueChange={(value) =>
                setFilters({ ...filters, priceRange: value })
              }
              options={[
                { value: "all", label: "All Prices" },
                { value: "0-500", label: `Under ${formatCurrency(500)}` },
                {
                  value: "500-1000",
                  label: `${formatCurrency(500)} - ${formatCurrency(1000)}`,
                },
                {
                  value: "1000-3000",
                  label: `${formatCurrency(1000)} - ${formatCurrency(3000)}`,
                },
                {
                  value: "3000-10000",
                  label: `${formatCurrency(3000)} - ${formatCurrency(10000)}`,
                },
                { value: "10000+", label: `${formatCurrency(10000)}+` },
              ]}
              width="w-full"
            />

            <LuxurySelect
              value={filters.stockLevel}
              onValueChange={(value) =>
                setFilters({ ...filters, stockLevel: value })
              }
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
              onValueChange={(value) =>
                setFilters({ ...filters, sortBy: value })
              }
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

        {isLoading ? (
          <TableSkeleton rows={10} />
        ) : error ? (
          <Card className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <h3 className="text-lg font-semibold">Failed to load products</h3>
              <p className="text-muted-foreground">{getErrorMessage(error)}</p>
              <Button
                onClick={() => refetch()}
                variant="outline"
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" /> Retry
              </Button>
            </div>
          </Card>
        ) : filteredProducts.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="flex flex-col items-center gap-4">
              <ImageIcon className="h-16 w-16 text-muted-foreground/40" />
              <h3 className="text-lg font-semibold">No products found</h3>
              <p className="text-muted-foreground">
                {filters.search || filters.category !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "Get started by adding your first product"}
              </p>
              {!filters.search && filters.category === "all" && (
                <Button onClick={handleAdd} className="gap-2">
                  <Plus className="h-4 w-4" /> Add Product
                </Button>
              )}
            </div>
          </Card>
        ) : (
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="w-12 p-4">
                      <Checkbox
                        checked={
                          selectedIds.length === filteredProducts.length &&
                          filteredProducts.length > 0
                        }
                        onCheckedChange={() =>
                          setSelectedIds(
                            selectedIds.length === filteredProducts.length
                              ? []
                              : filteredProducts.map((p) => p.id),
                          )
                        }
                      />
                    </th>
                    <th className="text-left p-4 font-medium">Product</th>
                    <th className="text-left p-4 font-medium">Category</th>
                    <th className="text-left p-4 font-medium">Price</th>
                    <th className="text-left p-4 font-medium">Stock</th>
                    <th className="text-right p-4 font-medium pr-8">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="border-t hover:bg-muted/50">
                      <td className="p-4">
                        <Checkbox
                          checked={selectedIds.includes(product.id)}
                          onCheckedChange={() =>
                            setSelectedIds((prev) =>
                              prev.includes(product.id)
                                ? prev.filter((i) => i !== product.id)
                                : [...prev, product.id],
                            )
                          }
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-4">
                          <img
                            src={
                              product.main_image ||
                              product.image_url ||
                              "/placeholder.svg"
                            }
                            alt={product.name}
                            className="w-12 h-12 rounded-lg object-cover border"
                            loading="lazy"
                          />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{product.name}</p>
                              {product.is_featured && (
                                <Badge
                                  variant="default"
                                  className="bg-amber-500 text-white"
                                >
                                  <Star className="h-3 w-3 mr-1" /> Featured
                                </Badge>
                              )}
                              {product.is_new_arrival && (
                                <Badge
                                  variant="default"
                                  className="bg-emerald-500 text-white"
                                >
                                  <Sparkles className="h-3 w-3 mr-1" /> New
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              ID: {product.id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="secondary">{product.category}</Badge>
                      </td>
                      <td className="p-4">
                        {product.sale_price ? (
                          <div>
                            <span className="line-through text-muted-foreground">
                              {formatCurrency(product.price)}
                            </span>
                            <span className="font-semibold ml-2 text-emerald-600">
                              {formatCurrency(product.sale_price)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-semibold">
                            {formatCurrency(product.price)}
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <Badge
                          variant={
                            product.stock > 20
                              ? "default"
                              : product.stock > 0
                                ? "secondary"
                                : "destructive"
                          }
                        >
                          {product.stock} in stock
                        </Badge>
                      </td>
                      <td className="p-4 text-right pr-8">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(product)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => handleDeleteClick(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-8">
            <p className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}

        <ProductDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          product={selectedProduct}
          onSuccess={() =>
            queryClient.invalidateQueries({ queryKey: ["admin-products"] })
          }
        />

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Product?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone.
              </AlertDialogDescription>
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

        <AlertDialog
          open={bulkStockDialogOpen}
          onOpenChange={setBulkStockDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Set Stock Level</AlertDialogTitle>
              <AlertDialogDescription>
                Set the same stock level for {selectedIds.length} selected
                product
                {selectedIds.length > 1 ? "s" : ""}.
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
              <AlertDialogAction
                onClick={handleBulkStock}
                className="bg-amber-600"
              >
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
