import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { StandardProductGrid } from "@/components/VirtualizedProductGrid";
import { Button } from "@/components/ui/button";
import { Filter, SlidersHorizontal, X, ChevronDown, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ProductGridSkeleton } from "@/components/ProductSkeleton";
import { useCart } from "@/hooks/useCart";
import { useQuery } from "@tanstack/react-query";
import { useImagePreload, queueImagePreload } from "@/hooks/useImagePreload";
import { SEOHead } from "@/components/SEOHead";
import { ProductFilters } from "@/components/ProductFilters";
import { useProductFilters } from "@/hooks/useProductFilters";
import { useInfiniteProducts } from "@/hooks/useInfiniteProducts";
import { EmptyState } from "@/components/EmptyState";
import { toast } from "sonner";

const Products = () => {
  const [showFilters, setShowFilters] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const { addToCart } = useCart();
  const loadMoreRef = useRef<HTMLDivElement>(null);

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

  // Infinite products query
  const {
    data: infiniteData,
    isLoading: loading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProducts({
    categories: selectedCategories,
    sortBy,
    searchQuery,
    priceRange,
    availabilityFilter,
    selectedRatings,
    selectedSizes,
    pageSize: 12,
  });

  // Flatten pages into single array
  const products = useMemo(
    () => infiniteData?.pages.flatMap((p) => p.products) || [],
    [infiniteData],
  );
  const totalCount = infiniteData?.pages[0]?.totalCount || 0;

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

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: "400px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleAddToCart = useCallback(
    async (productId: string, stock: number) => {
      if (stock === 0) {
        toast.error("This item is out of stock");
        return;
      }
      try {
        await addToCart(productId, null, 1);
        toast.success("Added to cart!");
      } catch {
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
    <div className="page-wrapper">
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
          <h1 className="text-4xl md:text-6xl font-display font-bold text-foreground mb-4 tracking-tight">
            {searchQuery ? (
              <>
                Results for "
                <span className="text-primary">
                  {searchQuery}
                </span>
                "
              </>
            ) : (
              "The Collection"
            )}
          </h1>
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-6">
            <p className="text-lg text-muted-foreground font-light">
              Found <strong>{totalCount}</strong> exquisite piece
              {totalCount !== 1 ? "s" : ""}
            </p>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowFilters(!showFilters)}
              className="lg:hidden bg-secondary border-border rounded-2xl"
            >
              <Filter className="h-5 w-5 mr-3" />
              Filter Results
              {activeFiltersCount > 0 && (
                <span className="ml-3 px-2.5 py-1 text-xs rounded-full bg-primary text-primary-foreground font-bold">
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
                className={`fixed inset-0 z-50 pt-20 px-6 pb-20 bg-background overflow-y-auto lg:relative lg:inset-auto lg:z-auto lg:pt-0 lg:px-0 lg:pb-0 lg:w-80 lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] ${showFilters ? "block" : "hidden lg:block"}`}
              >
                <div className="flex items-center justify-between mb-8 lg:hidden">
                  <h2 className="text-2xl font-bold flex items-center gap-3">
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
                        className="h-9 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 px-4 flex items-center gap-2 group transition-all"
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
                  className="appearance-none bg-secondary border border-border rounded-2xl px-6 py-3.5 pr-12 text-sm font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer hover:border-border/80"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="featured">Luxury: Curated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Collection: Newest</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none group-hover:text-foreground transition-colors" />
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

            {loading && <ProductGridSkeleton count={12} />}

            {!loading && !isError && products.length > 0 && (
              <>
                <StandardProductGrid
                  products={products}
                  loading={false}
                  onAddToCart={(productId) => {
                    const product = products.find((p) => p.id === productId);
                    if (product) handleAddToCart(productId, product.stock);
                  }}
                />

                {/* Infinite scroll sentinel */}
                <div ref={loadMoreRef} className="flex justify-center py-8">
                  {isFetchingNextPage && (
                    <div className="flex items-center gap-3 text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span className="text-sm font-medium">Loading more...</span>
                    </div>
                  )}
                  {!hasNextPage && products.length > 0 && (
                    <p className="text-sm text-muted-foreground">
                      You've seen all {totalCount} items
                    </p>
                  )}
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
