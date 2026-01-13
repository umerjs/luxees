import { useState, useMemo, useEffect, useCallback, memo } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SmartProductGrid } from "@/components/VirtualizedProductGrid";
import { Pagination } from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Filter, SlidersHorizontal, X, ChevronDown, Sparkles, Star, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePagination } from "@/hooks/usePagination";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ProductGridSkeleton } from "@/components/ProductSkeleton";
import { useCart } from "@/hooks/useCart";
import { useQuery } from "@tanstack/react-query";
import { useImagePreload, queueImagePreload } from "@/hooks/useImagePreload";
import { SEOHead, generateWebPageSchema } from "@/components/SEOHead";

interface Product {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  category: string;
  stock: number;
  created_at?: string;
}

const Products = () => {
  const [showFilters, setShowFilters] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedPriceRanges, setSelectedPriceRanges] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000]);
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [availabilityFilter, setAvailabilityFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState("featured");
  const pagination = usePagination({ initialPageSize: 12 });
  const { addToCart } = useCart();

  // Fetch categories from database
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("name, slug")
        .eq("active", true)
        .order("name");

      if (error) throw error;
      return data || [];
    },
    staleTime: 30 * 60 * 1000, // 30 minutes
    gcTime: 60 * 60 * 1000, // 60 minutes
  });

  // Build categories list with "All" option
  const categories = useMemo(() => {
    const dbCategories = categoriesData?.map(c => c.name) || [];
    return ["All", ...dbCategories];
  }, [categoriesData]);

  // Use React Query for products with aggressive caching
  const { data: productsData, isLoading: loading, error } = useQuery({
    queryKey: ['products', pagination.currentPage, pagination.pageSize],
    queryFn: async () => {
      const { data, error, count } = await supabase
        .from("products")
        .select("*", { count: 'exact' })
        .order("created_at", { ascending: false })
        .range(pagination.getOffset(), pagination.getOffset() + pagination.getLimit() - 1);

      if (error) throw error;

      return {
        data: (data || []).map((p: any) => ({
          ...p,
          price: Number(p.price),
        })) as Product[],
        count: count || 0
      };
    },
    staleTime: 20 * 60 * 1000, // 20 minutes
    gcTime: 60 * 60 * 1000, // 60 minutes
  });

  const products = productsData?.data || [];
  const totalCount = productsData?.count || 0;

  const searchQuery = searchParams.get("search") || "";

  // Preload first batch of product images for faster initial load
  const firstBatchImages = useMemo(() => {
    return products.slice(0, 6)
      .map(p => p.image_url)
      .filter((url): url is string => !!url);
  }, [products]);

  useImagePreload(firstBatchImages, { priority: "high" });

  // Preload remaining images in background
  useEffect(() => {
    const remainingImages = products.slice(6)
      .map(p => p.image_url)
      .filter((url): url is string => !!url);
    
    remainingImages.forEach(url => queueImagePreload(url));
  }, [products]);

  const handleAddToCart = useCallback(async (productId: string, stock: number) => {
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
  }, [addToCart]);

  // Handle window resize for responsive behavior
  useEffect(() => {
    const checkDesktop = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  // Sync category from URL
  useEffect(() => {
    const categoryParam = searchParams.get("category");
    if (categoryParam) {
      // Handle special cases for men/women categories
      let formatted = categoryParam;
      if (categoryParam === "men") {
        formatted = "mens";
      } else if (categoryParam === "women") {
        formatted = "women";
      } else {
        formatted = categoryParam
          .split("-")
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      }
      
      setSelectedCategories(prev => {
        if (!prev.includes(formatted)) {
          return [formatted];
        }
        return prev;
      });
    }
  }, [searchParams]);

  // Toggle handlers
  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => {
      if (category === "All") {
        return [];
      }
      
      if (prev.includes(category)) {
        return prev.filter(c => c !== category);
      }
      
      return [...prev.filter(c => c !== "All"), category];
    });
  };

  const togglePriceRange = (range: string) => {
    setSelectedPriceRanges(prev =>
      prev.includes(range) ? prev.filter(r => r !== range) : [...prev, range]
    );
  };

  const toggleSize = (size: string) => {
    setSelectedSizes(prev =>
      prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size]
    );
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedPriceRanges([]);
    setSelectedSizes([]);
    setPriceRange([0, 1000]);
    setSelectedRatings([]);
    setAvailabilityFilter("all");
    setSortBy("featured");
    
    // Clear URL params
    const newParams = new URLSearchParams(searchParams);
    newParams.delete("category");
    setSearchParams(newParams);
    
    toast.success("Filters cleared!");
  };

  // Filter & sort logic
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = [...products];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(p =>
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query)
      );
    }

    // Category filter (case-insensitive)
    if (selectedCategories.length > 0 && !selectedCategories.includes("All")) {
      filtered = filtered.filter(p => 
        selectedCategories.some(cat => cat.toLowerCase() === p.category.toLowerCase())
      );
    }

    // Price range slider filter
    filtered = filtered.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1]);

    // Checkbox price range filter (legacy)
    if (selectedPriceRanges.length > 0) {
      filtered = filtered.filter(p =>
        selectedPriceRanges.some(range => {
          const price = p.price;
          if (range === "Under $50") return price < 50;
          if (range === "$50 - $100") return price >= 50 && price <= 100;
          if (range === "$100 - $200") return price > 100 && price <= 200;
          if (range === "$200 - $500") return price > 200 && price <= 500;
          if (range === "Over $500") return price > 500;
          return false;
        })
      );
    }

    // Availability filter
    if (availabilityFilter === "in-stock") {
      filtered = filtered.filter(p => p.stock > 0);
    } else if (availabilityFilter === "out-of-stock") {
      filtered = filtered.filter(p => p.stock === 0);
    }

    // Sort
    switch (sortBy) {
      case "price-low":
        filtered.sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        filtered.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        filtered.sort((a, b) => {
          const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
          const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
          return dateB - dateA;
        });
        break;
      case "featured":
      default:
        break;
    }

    return filtered;
  }, [products, searchQuery, selectedCategories, selectedPriceRanges, priceRange, availabilityFilter, sortBy]);

  const priceRanges = ["Under $50", "$50 - $100", "$100 - $200", "$200 - $500", "Over $500"];
  const sizes = ["XS", "S", "M", "L", "XL", "XXL"];

  const activeFiltersCount = selectedCategories.length + selectedPriceRanges.length + selectedSizes.length + selectedRatings.length + (availabilityFilter !== "all" ? 1 : 0) + ((priceRange[0] !== 0 || priceRange[1] !== 1000) ? 1 : 0);

  // Generate SEO title based on filters
  const seoTitle = useMemo(() => {
    if (searchQuery) return `Search: ${searchQuery} | LUXE Products`;
    if (selectedCategories.length === 1) return `${selectedCategories[0]} Fashion | LUXE Premium Collection`;
    return "Shop All Products | LUXE Premium Fashion Store";
  }, [searchQuery, selectedCategories]);

  const seoDescription = useMemo(() => {
    if (searchQuery) return `Find ${searchQuery} at LUXE. Browse our premium fashion collection with ${filteredAndSortedProducts.length} items available.`;
    if (selectedCategories.length === 1) return `Shop ${selectedCategories[0]} fashion at LUXE. Discover premium ${selectedCategories[0].toLowerCase()} clothing and accessories.`;
    return "Browse our complete collection of premium fashion clothing and accessories. Filter by category, price, and availability. Free shipping on orders over $100.";
  }, [searchQuery, selectedCategories, filteredAndSortedProducts.length]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-amber-50 via-orange-50 to-pink-50">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        keywords="shop fashion, buy clothing online, premium fashion, designer clothes, fashion store"
        canonicalUrl="/products"
        structuredData={generateWebPageSchema({
          name: seoTitle,
          description: seoDescription,
          url: "https://luxurious-store.vercel.app/products",
        })}
      />
      <Navigation />

      <main className="container mx-auto px-4 py-12 flex-1">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <h1 className="text-5xl md:text-6xl font-bold text-gray-800 mb-3">
            {searchQuery ? (
              <>
                Results for "
                <span className="text-gradient bg-gradient-to-r from-amber-600 to-pink-600 bg-clip-text text-transparent">
                  {searchQuery}
                </span>
                "
              </>
            ) : (
              "All Products"
            )}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-lg text-gray-600">
              <strong>{filteredAndSortedProducts.length}</strong> cozy find{filteredAndSortedProducts.length !== 1 ? 's' : ''}
            </p>

            {/* Mobile Filter Toggle */}
            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden bg-white/80 backdrop-blur-sm border-amber-200 hover:bg-amber-50"
              aria-label="Toggle filters"
              aria-expanded={showFilters}
            >
              <Filter className="h-5 w-5 mr-2" />
              Filters
              {activeFiltersCount > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gradient-to-r from-amber-500 to-pink-500 text-white font-bold">
                  {activeFiltersCount}
                </span>
              )}
            </Button>
          </div>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar - Floating Glass Card */}
          <AnimatePresence mode="wait">
            {(showFilters || isDesktop) && (
              <motion.aside
                key="filters-sidebar"
                initial={{ x: -300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -300, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className={`fixed top-20 left-0 z-40 w-80 max-h-[calc(100vh-6rem)] bg-white/90 backdrop-blur-xl shadow-2xl p-4 overflow-y-auto lg:relative lg:top-0 lg:w-72 lg:max-h-[600px] lg:shadow-xl lg:rounded-3xl lg:border lg:border-amber-100 ${
                  showFilters ? "block" : "hidden lg:block"
                }`}
                role="complementary"
                aria-label="Product filters"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold flex items-center text-gray-800">
                    <SlidersHorizontal className="h-5 w-5 mr-2 text-amber-600" aria-hidden="true" />
                    Filters
                  </h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowFilters(false)}
                    className="lg:hidden"
                    aria-label="Close filters"
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {/* Category */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <Sparkles className="h-4 w-4 mr-1 text-amber-500" aria-hidden="true" />
                    Category
                  </h3>
                  <div className="space-y-2" role="group" aria-label="Product categories">
                    {categories.map(cat => (
                      <label
                        key={cat}
                        className="flex items-center text-sm cursor-pointer hover:text-amber-600 transition-colors group"
                      >
                        <input
                          type="checkbox"
                          className="mr-3 h-4 w-4 rounded border-amber-300 text-amber-600 focus:ring-amber-500 cursor-pointer"
                          checked={cat === "All" ? selectedCategories.length === 0 : selectedCategories.includes(cat)}
                          onChange={() => toggleCategory(cat)}
                          aria-label={`Filter by ${cat}`}
                        />
                        <span className="group-hover:translate-x-1 transition-transform">
                          {cat}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Price Range Slider */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <Sparkles className="h-4 w-4 mr-1 text-pink-500" aria-hidden="true" />
                    Price Range
                  </h3>
                  <div className="px-2">
                    <Slider
                      min={0}
                      max={1000}
                      step={10}
                      value={priceRange}
                      onValueChange={(value) => setPriceRange(value as [number, number])}
                      className="mb-4"
                    />
                    <div className="flex justify-between text-sm text-gray-600">
                      <span>${priceRange[0]}</span>
                      <span>${priceRange[1]}</span>
                    </div>
                  </div>
                </div>

                {/* Availability Filter */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <Package className="h-4 w-4 mr-1 text-green-500" aria-hidden="true" />
                    Availability
                  </h3>
                  <div className="space-y-2" role="group" aria-label="Availability options">
                    <label className="flex items-center text-sm cursor-pointer hover:text-green-600 transition-colors">
                      <input
                        type="radio"
                        name="availability"
                        className="mr-3 h-4 w-4 border-green-300 text-green-600 focus:ring-green-500"
                        checked={availabilityFilter === "all"}
                        onChange={() => setAvailabilityFilter("all")}
                        aria-label="Show all products"
                      />
                      <span>All Products</span>
                    </label>
                    <label className="flex items-center text-sm cursor-pointer hover:text-green-600 transition-colors">
                      <input
                        type="radio"
                        name="availability"
                        className="mr-3 h-4 w-4 border-green-300 text-green-600 focus:ring-green-500"
                        checked={availabilityFilter === "in-stock"}
                        onChange={() => setAvailabilityFilter("in-stock")}
                        aria-label="Show only in-stock products"
                      />
                      <span>In Stock</span>
                    </label>
                    <label className="flex items-center text-sm cursor-pointer hover:text-green-600 transition-colors">
                      <input
                        type="radio"
                        name="availability"
                        className="mr-3 h-4 w-4 border-green-300 text-green-600 focus:ring-green-500"
                        checked={availabilityFilter === "out-of-stock"}
                        onChange={() => setAvailabilityFilter("out-of-stock")}
                        aria-label="Show only out-of-stock products"
                      />
                      <span>Out of Stock</span>
                    </label>
                  </div>
                </div>

                {/* Ratings Filter */}
                <div className="mb-6">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                    <Star className="h-4 w-4 mr-1 text-yellow-500" aria-hidden="true" />
                    Customer Rating
                  </h3>
                  <div className="space-y-2" role="group" aria-label="Rating filters">
                    {[5, 4, 3].map(rating => (
                      <label 
                        key={rating}
                        className="flex items-center text-sm cursor-pointer hover:text-yellow-600 transition-colors"
                      >
                        <input
                          type="checkbox"
                          className="mr-3 h-4 w-4 rounded border-yellow-300 text-yellow-600 focus:ring-yellow-500"
                          checked={selectedRatings.includes(rating)}
                          onChange={() => {
                            setSelectedRatings(prev =>
                              prev.includes(rating)
                                ? prev.filter(r => r !== rating)
                                : [...prev, rating]
                            );
                          }}
                          aria-label={`Filter by ${rating} stars and up`}
                        />
                        <div className="flex items-center gap-1">
                          {Array.from({ length: rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-yellow-500 text-yellow-500" />
                          ))}
                          <span className="ml-1">& Up</span>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Size */}
                <div className="mb-8">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Size</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Note: Size filtering is currently not available for all products
                  </p>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Product sizes">
                    {sizes.map(size => (
                      <Button
                        key={size}
                        variant={selectedSizes.includes(size) ? "default" : "outline"}
                        size="sm"
                        className={`h-10 w-12 rounded-xl font-bold transition-all ${
                          selectedSizes.includes(size)
                            ? "bg-gradient-to-r from-amber-500 to-pink-500 text-white shadow-lg"
                            : "border-amber-200 hover:bg-amber-50"
                        }`}
                        onClick={() => toggleSize(size)}
                        aria-label={`Filter by size ${size}`}
                        aria-pressed={selectedSizes.includes(size)}
                      >
                        {size}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Clear Filters */}
                {activeFiltersCount > 0 && (
                  <Button
                    variant="outline"
                    className="w-full mt-6 border-amber-300 text-amber-700 hover:bg-amber-50"
                    onClick={clearFilters}
                  >
                    Clear All Filters
                  </Button>
                )}
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Overlay for mobile */}
          {showFilters && !isDesktop && (
            <div
              className="fixed inset-0 bg-black/50 z-30 lg:hidden"
              onClick={() => setShowFilters(false)}
              role="button"
              aria-label="Close filters overlay"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
                  setShowFilters(false);
                }
              }}
            />
          )}

          {/* Products Grid */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3"
              >
                <label htmlFor="sort-select" className="text-sm font-medium text-gray-700">
                  Sort by:
                </label>
                <div className="relative">
                  <select
                    id="sort-select"
                    className="appearance-none bg-white/80 backdrop-blur-sm border border-amber-200 rounded-xl px-5 py-3 pr-10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-400 transition-all cursor-pointer"
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    aria-label="Sort products"
                  >
                    <option value="featured">Featured</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="newest">Newest First</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" aria-hidden="true" />
                </div>
              </motion.div>
            </div>

            {/* Error State */}
            {error && !loading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-20"
              >
                <div className="bg-red-50 border border-red-200 rounded-3xl p-12 max-w-md mx-auto">
                  <p className="text-xl text-red-600 mb-6">{error?.message || "Failed to load products"}</p>
                  <Button
                    onClick={() => window.location.reload()}
                    className="bg-red-600 text-white hover:bg-red-700"
                  >
                    Retry
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Loading State */}
            {loading && (
              <ProductGridSkeleton count={pagination.pageSize} />
            )}

            {/* Products Grid - Smart virtualization for 50+ products */}
            {!loading && !error && filteredAndSortedProducts.length > 0 && (
              <>
                <SmartProductGrid
                  products={filteredAndSortedProducts}
                  loading={false}
                  onAddToCart={(productId) => {
                    const product = filteredAndSortedProducts.find(p => p.id === productId);
                    if (product) handleAddToCart(productId, product.stock);
                  }}
                />

                {/* Pagination - only shown for non-virtualized grids */}
                {filteredAndSortedProducts.length < 50 && totalCount > pagination.pageSize && (
                  <Pagination
                    currentPage={pagination.currentPage}
                    totalPages={Math.ceil(totalCount / pagination.pageSize)}
                    onPageChange={pagination.goToPage}
                    pageSize={pagination.pageSize}
                    onPageSizeChange={pagination.changePageSize}
                  />
                )}
              </>
            )}

            {/* Empty State */}
            {!loading && !error && filteredAndSortedProducts.length === 0 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-20"
              >
                <div className="bg-white/70 backdrop-blur-md rounded-3xl p-12 max-w-md mx-auto shadow-xl">
                  <p className="text-xl text-gray-600 mb-6">
                    {searchQuery 
                      ? `No products found for "${searchQuery}"`
                      : "No products match your filters"}
                  </p>
                  <Button
                    onClick={clearFilters}
                    className="bg-gradient-to-r from-amber-500 to-pink-500 text-white hover:shadow-xl hover:scale-105 transition-all"
                  >
                    Clear Filters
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
