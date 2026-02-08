import { useState, useMemo, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SmartProductGrid } from "@/components/VirtualizedProductGrid";
import { Pagination } from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { Filter, SlidersHorizontal, X, ChevronDown, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePagination } from "@/hooks/usePagination";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ProductGridSkeleton } from "@/components/ProductSkeleton";
import { useCart } from "@/hooks/useCart";
import { useQuery } from "@tanstack/react-query";
import { useImagePreload, queueImagePreload } from "@/hooks/useImagePreload";
import { SEOHead } from "@/components/SEOHead";
import { ProductFilters } from "@/components/ProductFilters";
import { useProductFilters } from "@/hooks/useProductFilters";

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category: string;
  stock: number;
  created_at?: string;
  rating?: number;
}

const Products = () => {
  const [showFilters, setShowFilters] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const pagination = usePagination({ initialPageSize: 12 });

  const {
    selectedCategories,
    setSelectedCategories,
    toggleCategory,
    priceRange,
    setPriceRange,
    selectedRatings,
    setSelectedRatings,
    toggleRating,
    availabilityFilter,
    setAvailabilityFilter,
    sortBy,
    setSortBy,
    clearFilters,
    activeFiltersCount,
    searchQuery,
  } = useProductFilters();

  // Reset pagination when filters change
  useEffect(() => {
    pagination.goToPage(1);
  }, [
    selectedCategories,
    priceRange,
    selectedRatings,
    availabilityFilter,
    sortBy,
    searchQuery,
  ]);

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("name, slug")
        .eq("active", true)
        .order("name");

      if (error) throw error;
      return data || [];
    },
    staleTime: 30 * 60 * 1000,
  });

  const categories = useMemo(() => {
    const dbCategories = categoriesData?.map((c) => c.name) || [];
    return ["All", ...dbCategories];
  }, [categoriesData]);

  // Query implementation
  const {
    data: productsData,
    isLoading: loading,
    error,
  } = useQuery({
    queryKey: [
      "products",
      pagination.currentPage,
      pagination.pageSize,
      searchQuery,
      selectedCategories,
      priceRange,
      availabilityFilter,
      sortBy,
      selectedRatings,
    ],
    queryFn: async () => {
      let query = supabase.from("products").select("*", { count: "exact" });

      if (searchQuery) {
        query = query.or(
          `name.ilike.%${searchQuery}%,category.ilike.%${searchQuery}%`,
        );
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes("All")
      ) {
        query = query.in("category", selectedCategories);
      }

      query = query.gte("price", priceRange[0]).lte("price", priceRange[1]);

      if (availabilityFilter === "in-stock") query = query.gt("stock", 0);
      else if (availabilityFilter === "out-of-stock")
        query = query.eq("stock", 0);

      // Sorting
      switch (sortBy) {
        case "price-low":
          query = query.order("price", { ascending: true });
          break;
        case "price-high":
          query = query.order("price", { ascending: false });
          break;
        case "newest":
          query = query.order("created_at", { ascending: false });
          break;
        case "featured":
        default:
          query = query.order("created_at", { ascending: false });
          break;
      }

      const from = pagination.getOffset();
      const to = from + pagination.getLimit() - 1;

      console.debug("[Products] Fetching with params:", {
        from,
        to,
        searchQuery,
        selectedCategories,
        priceRange,
        availabilityFilter,
        sortBy,
      });

      const { data, error, count } = await query.range(from, to);

      if (error) {
        console.error("[Products] Fetch error:", error);
        throw error;
      }

      console.debug(
        `[Products] Successfully fetched ${data?.length} items. Total count: ${count}`,
      );

      return {
        data: (data || []).map((p: any) => ({
          ...p,
          price: Number(p.price),
        })) as Product[],
        count: count || 0,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  const products = productsData?.data || [];
  const totalCount = productsData?.count || 0;

  // Preload images
  const firstBatchImages = useMemo(() => {
    return products
      .slice(0, 6)
      .map((p) => p.image_url)
      .filter((url): url is string => !!url);
  }, [products]);
  useImagePreload(firstBatchImages, { priority: "high" });

  useEffect(() => {
    const remainingImages = products
      .slice(6)
      .map((p) => p.image_url)
      .filter((url): url is string => !!url);
    remainingImages.forEach((url) => queueImagePreload(url));
  }, [products]);

  const handleAddToCart = useCallback(
    async (productId: string, stock: number) => {
      if (stock === 0) {
        toast.error("This item is out of stock");
        return;
      }
      try {
        await addToCart(productId, null, 1);
        toast.success("Added to cart!");
      } catch (error) {
        console.error("Error adding to cart:", error);
        toast.error("Failed to add to cart");
      }
    },
    [addToCart],
  );

  // Responsive check
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  const seoTitle = useMemo(() => {
    if (searchQuery) return `Search: ${searchQuery} | LUXE Products`;
    if (selectedCategories.length === 1)
      return `${selectedCategories[0]} Fashion | LUXE Premium Collection`;
    return "Shop All Products | LUXE Premium Fashion Store";
  }, [searchQuery, selectedCategories]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50/50 to-pink-50">
      <SEOHead
        title={seoTitle}
        description="Browse our complete collection of premium fashion clothing and accessories."
        canonicalUrl="/products"
      />
      <Navigation />

      <main className="container mx-auto px-4 py-12 flex-1">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center lg:text-left"
        >
          <h1 className="text-5xl md:text-6xl font-display font-bold text-gray-800 mb-3 tracking-tight">
            {searchQuery ? (
              <>
                Results for "
                <span className="bg-gradient-to-r from-amber-600 to-pink-600 bg-clip-text text-transparent">
                  {searchQuery}
                </span>
                "
              </>
            ) : (
              "All Products"
            )}
          </h1>
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-4">
            <p className="text-lg text-gray-600 font-light italic">
              Discovery: <strong>{totalCount}</strong> premium piece
              {totalCount !== 1 ? "s" : ""}
            </p>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden bg-card border-border hover:bg-muted rounded-xl"
            >
              <Filter className="h-5 w-5 mr-2" />
              Refine
              {activeFiltersCount > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-primary text-primary-foreground font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </Button>
          </div>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-12">
          <AnimatePresence mode="wait">
            {(showFilters || isDesktop) && (
              <motion.aside
                key="filters-sidebar"
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className={`fixed top-0 left-0 right-0 bottom-0 z-50 pt-24 px-6 bg-background overflow-y-auto lg:relative lg:top-auto lg:left-auto lg:right-auto lg:bottom-auto lg:z-auto lg:pt-0 lg:px-0 lg:w-80 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] ${showFilters ? "block" : "hidden lg:block"}`}
              >
                {/* Mobile header */}
                <div className="flex items-center justify-between mb-8 lg:hidden">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <SlidersHorizontal className="h-6 w-6 text-primary" />{" "}
                    Refine
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowFilters(false)}
                    className="rounded-full h-12 w-12 hover:bg-muted"
                  >
                    <X className="h-6 w-6" />
                  </Button>
                </div>

                <ProductFilters
                  categories={categories}
                  selectedCategories={selectedCategories}
                  toggleCategory={toggleCategory}
                  priceRange={priceRange}
                  setPriceRange={setPriceRange}
                  availabilityFilter={availabilityFilter}
                  setAvailabilityFilter={setAvailabilityFilter}
                  selectedRatings={selectedRatings}
                  toggleRating={toggleRating}
                  selectedSizes={[]}
                  toggleSize={() => {}}
                  clearFilters={clearFilters}
                  activeFiltersCount={activeFiltersCount}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-8 flex-wrap gap-4">
              {/* Active Filter Chips */}
              <div className="flex flex-wrap gap-2">
                <AnimatePresence>
                  {selectedCategories.map((cat) => (
                    <motion.div
                      key={`cat-${cat}`}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleCategory(cat)}
                        className="h-8 rounded-full bg-amber-100/50 text-amber-900 border border-amber-200 hover:bg-amber-200 px-3 py-1 flex items-center gap-1.5 group"
                      >
                        <span className="text-xs font-semibold">{cat}</span>
                        <X className="h-3 w-3 text-amber-500 group-hover:text-amber-700 transition-colors" />
                      </Button>
                    </motion.div>
                  ))}

                  {(priceRange[0] > 0 || priceRange[1] < 5000) && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPriceRange([0, 5000])}
                        className="h-8 rounded-full bg-pink-100/50 text-pink-900 border border-pink-200 hover:bg-pink-200 px-3 py-1 flex items-center gap-1.5 group"
                      >
                        <span className="text-xs font-semibold">
                          ${priceRange[0]} - ${priceRange[1]}
                        </span>
                        <X className="h-3 w-3 text-pink-500 group-hover:text-pink-700 transition-colors" />
                      </Button>
                    </motion.div>
                  )}

                  {availabilityFilter !== "all" && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setAvailabilityFilter("all")}
                        className="h-8 rounded-full bg-green-100/50 text-green-900 border border-green-200 hover:bg-green-200 px-3 py-1 flex items-center gap-1.5 group"
                      >
                        <span className="text-xs font-semibold">
                          {availabilityFilter === "in-stock"
                            ? "In Stock"
                            : "Awaiting Arrival"}
                        </span>
                        <X className="h-3 w-3 text-green-500 group-hover:text-green-700 transition-colors" />
                      </Button>
                    </motion.div>
                  )}

                  {selectedRatings.map((rating) => (
                    <motion.div
                      key={`rating-${rating}`}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.8 }}
                    >
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleRating(rating)}
                        className="h-8 rounded-full bg-yellow-100/50 text-yellow-900 border border-yellow-200 hover:bg-yellow-200 px-3 py-1 flex items-center gap-1.5 group"
                      >
                        <span className="text-xs font-semibold flex items-center gap-1">
                          {rating}{" "}
                          <Star className="h-2 w-2 fill-yellow-600 text-yellow-600" />{" "}
                          & Up
                        </span>
                        <X className="h-3 w-3 text-yellow-500 group-hover:text-yellow-700 transition-colors" />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="relative group ml-auto">
                <select
                  className="appearance-none bg-card border border-border rounded-xl px-6 py-3 pr-12 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer hover:bg-muted shadow-sm"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Luxury: Curated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Collection: Newest</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none group-hover:text-primary transition-colors" />
              </div>
            </div>

            {error && !loading && (
              <div className="text-center py-20 bg-red-50/50 rounded-3xl border border-red-100">
                <p className="text-red-600 mb-6 font-medium text-lg">
                  Unable to load the collection
                </p>
                <Button
                  onClick={() => window.location.reload()}
                  variant="outline"
                  className="border-red-200 text-red-600 hover:bg-red-100 rounded-xl px-8 py-6"
                >
                  Retry Connection
                </Button>
              </div>
            )}

            {loading && <ProductGridSkeleton count={pagination.pageSize} />}

            {!loading && !error && products.length > 0 && (
              <>
                <SmartProductGrid
                  products={products}
                  loading={false}
                  onAddToCart={(productId) => {
                    const product = products.find((p) => p.id === productId);
                    if (product) handleAddToCart(productId, product.stock);
                  }}
                />
                <div className="mt-16 flex justify-center">
                  <Pagination
                    currentPage={pagination.currentPage}
                    totalPages={Math.ceil(totalCount / pagination.pageSize)}
                    onPageChange={pagination.goToPage}
                    pageSize={pagination.pageSize}
                    onPageSizeChange={pagination.changePageSize}
                  />
                </div>
              </>
            )}

            {!loading && !error && products.length === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-24"
              >
                <div className="bg-card rounded-3xl p-16 max-w-lg mx-auto border border-border shadow-lg">
                  <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                    <Filter className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <h3 className="text-2xl font-display font-bold text-foreground mb-3">
                    No matches found
                  </h3>
                  <p className="text-muted-foreground mb-10 leading-relaxed font-light">
                    We couldn't find any treasures matching your current
                    selection. Try broadening your criteria.
                  </p>
                  <Button
                    onClick={clearFilters}
                    className="bg-primary text-primary-foreground font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all rounded-2xl px-10 py-7 text-lg"
                  >
                    Reset Selection
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Products;
