import { useState, useMemo, useEffect, useCallback } from "react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SmartProductGrid } from "@/components/VirtualizedProductGrid";
import { Pagination } from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { Filter, SlidersHorizontal, X, ChevronDown, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePagination } from "@/hooks/usePagination";
import { motion, AnimatePresence } from "framer-motion";
import { ProductGridSkeleton } from "@/components/ProductSkeleton";
import { useCart } from "@/hooks/useCart";
import { useQuery } from "@tanstack/react-query";
import { useImagePreload, queueImagePreload } from "@/hooks/useImagePreload";
import { SEOHead } from "@/components/SEOHead";
import { ProductFilters } from "@/components/ProductFilters";
import { useProductFilters } from "@/hooks/useProductFilters";
import { useProducts } from "@/hooks/useProducts";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "sonner";

const Products = () => {
  const [showFilters, setShowFilters] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const { addToCart } = useCart();
  const pagination = usePagination({ initialPageSize: 12 });

  const filterState = useProductFilters();
  const {
    selectedCategories,
    toggleCategory,
    priceRange,
    setPriceRange,
    selectedRatings,
    toggleRating,
    selectedSizes,
    toggleSize,
    availabilityFilter,
    setAvailabilityFilter,
    sortBy,
    setSortBy,
    clearFilters,
    activeFiltersCount,
    searchQuery,
  } = filterState;

  // Reset pagination when filters change
  useEffect(() => {
    pagination.goToPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Use the abstracted products hook
  const {
    data: productsData,
    isLoading: loading,
    isError,
    refetch,
  } = useProducts(
    {
      categories: selectedCategories,
      sortBy: sortBy as any,
      searchQuery,
      priceRange,
      availabilityFilter,
      selectedRatings,
      selectedSizes,
    },
    pagination.currentPage,
    pagination.pageSize
  );

  const products = useMemo(() => productsData?.products || [], [productsData?.products]);
  const totalCount = productsData?.totalCount || 0;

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
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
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
          className="mb-12 text-center lg:text-left"
        >
          <h1 className="text-4xl md:text-6xl font-display font-bold text-slate-900 dark:text-white mb-4 tracking-tight">
            {searchQuery ? (
              <>
                Results for "
                <span className="text-amber-600 dark:text-amber-400">
                  {searchQuery}
                </span>
                "
              </>
            ) : (
              "The Collection"
            )}
          </h1>
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-6">
            <p className="text-lg text-slate-500 dark:text-slate-400 font-light">
              Found <strong>{totalCount}</strong> exquisite piece
              {totalCount !== 1 ? "s" : ""}
            </p>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 rounded-2xl"
            >
              <Filter className="h-5 w-5 mr-3" />
              Filter Results
              {activeFiltersCount > 0 && (
                <span className="ml-3 px-2.5 py-1 text-xs rounded-full bg-amber-600 text-white font-bold">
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
                className={`fixed inset-0 z-50 pt-20 px-6 pb-20 bg-white dark:bg-slate-950 overflow-y-auto lg:relative lg:inset-auto lg:z-auto lg:pt-0 lg:px-0 lg:pb-0 lg:w-80 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] ${showFilters ? "block" : "hidden lg:block"}`}
              >
                <div className="flex items-center justify-between mb-8 lg:hidden">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
                    <SlidersHorizontal className="h-6 w-6 text-amber-600" />{" "}
                    Refine
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowFilters(false)}
                    className="rounded-full h-12 w-12 hover:bg-slate-100 dark:hover:bg-slate-800"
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
                  setAvailabilityFilter={(value) => setAvailabilityFilter(value as any)}
                  selectedRatings={selectedRatings}
                  toggleRating={toggleRating}
                  selectedSizes={selectedSizes}
                  toggleSize={toggleSize}
                  clearFilters={clearFilters}
                  activeFiltersCount={activeFiltersCount}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          <div className="flex-1">
            <div className="flex justify-between items-center mb-10 flex-wrap gap-4">
              <div className="flex flex-wrap gap-3">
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
                        className="h-9 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-100 dark:border-amber-800 hover:bg-amber-100 px-4 flex items-center gap-2 group transition-all"
                      >
                        <span className="text-xs font-semibold">{cat}</span>
                        <X className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100 transition-opacity" />
                      </Button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="relative group ml-auto">
                <select
                  className="appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-3.5 pr-12 text-sm font-semibold focus:outline-none focus:ring-4 focus:ring-amber-600/10 transition-all cursor-pointer hover:border-slate-300 dark:hover:border-slate-700"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Luxury: Curated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Collection: Newest</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none group-hover:text-slate-600 transition-colors" />
              </div>
            </div>

            {isError && !loading && (
              <EmptyState
                icon={RefreshCw}
                title="Something went wrong"
                description="Our collection is momentarily out of reach. Please try again."
                action={{
                  label: "Try Again",
                  onClick: () => refetch(),
                }}
              />
            )}

            {loading && <ProductGridSkeleton count={pagination.pageSize} />}

            {!loading && !isError && products.length > 0 && (
              <>
                <SmartProductGrid
                  products={products}
                  loading={false}
                  onAddToCart={(productId) => {
                    const product = products.find((p) => p.id === productId);
                    if (product) handleAddToCart(productId, product.stock);
                  }}
                />
                <div className="mt-12 flex flex-col items-center gap-6">
                  {/* Load More button for infinite discovery */}
                  {products.length < totalCount && (
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => pagination.goToPage(pagination.currentPage + 1)}
                      className="px-10 py-6 rounded-2xl font-bold text-base border-2 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all"
                    >
                      Load More Products ({totalCount - (pagination.currentPage * pagination.pageSize)} remaining)
                    </Button>
                  )}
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

            {!loading && !isError && products.length === 0 && (
              <EmptyState
                icon={Filter}
                title="No treasures found"
                description="We couldn't find any pieces matching your selection. Try broadening your criteria."
                action={{
                  label: "Reset All Filters",
                  onClick: clearFilters,
                }}
              />
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Products;
