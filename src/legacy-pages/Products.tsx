"use client";

import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { StandardProductGrid } from "@/features/products/components/VirtualizedProductGrid";
import { Button } from "@/shared/ui/button";
import { Filter, SlidersHorizontal, X, RefreshCw, Loader2 } from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { ProductGridSkeleton } from "@/entities/product/ui/ProductSkeleton";
import { useCart } from "@/app/providers/CartContext";
import { useQuery } from "@tanstack/react-query";
import {
  useImagePreload,
  queueImagePreload,
} from "@/shared/hooks/useImagePreload";
import { SEOHead } from "@/shared/ui/SEOHead";
import { ProductFilters } from "@/features/products/components/ProductFilters";
import { useProductFilters } from "@/features/products/hooks/useProductFilters";
import { useInfiniteProducts } from "@/features/products/hooks/useInfiniteProducts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { ActiveFilterTags } from "@/features/products/components/ActiveFilterTags";
import { toast } from "sonner";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";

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
        .select("name, slug, description")
        .eq("active", true)
        .order("name")
        .limit(200);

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
    if (searchQuery) return `Search: ${searchQuery} | Luxee Products`;
    if (selectedCategories.length === 1)
      return `${selectedCategories[0]} Fashion | Luxee Premium Collection`;
    return "Shop All Products | Luxee Premium Fashion Store";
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
                Results for "<span className="text-primary">{searchQuery}</span>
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
                className={`fixed inset-0 z-50 pt-20 px-6 pb-20 bg-background overflow-y-auto lg:sticky lg:inset-auto lg:z-auto lg:pt-0 lg:px-0 lg:pb-0 lg:w-80 lg:top-24 lg:self-start lg:max-h-[calc(100vh-8rem)] ${showFilters ? "block" : "hidden lg:block"}`}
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
                  setAvailabilityFilter={setAvailabilityFilter}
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
            {/* Active Filter Tags */}
            <div className="mb-6">
              <ActiveFilterTags
                categories={selectedCategories}
                onRemoveCategory={toggleCategory}
                priceRange={priceRange}
                onRemovePriceRange={() => setPriceRange([0, 50000])}
                ratings={selectedRatings}
                onRemoveRating={toggleRating}
                sizes={selectedSizes}
                onRemoveSize={toggleSize}
                availability={availabilityFilter}
                onRemoveAvailability={() => setAvailabilityFilter("all")}
              />
            </div>

            <div className="flex justify-between items-center mb-10 flex-wrap gap-4">
              <div className="ml-auto">
                <LuxurySelect
                  value={sortBy}
                  onValueChange={setSortBy}
                  options={[
                    { value: "featured", label: "Luxury: Curated" },
                    { value: "price-low", label: "Price: Low to High" },
                    { value: "price-high", label: "Price: High to Low" },
                    { value: "newest", label: "Collection: Newest" },
                  ]}
                  width="w-[220px]"
                />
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
                      <span className="text-sm font-medium">
                        Loading more...
                      </span>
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
                iconClassName="animate-pulse"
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
