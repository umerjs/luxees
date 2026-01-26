import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { SmartProductGrid } from "@/components/VirtualizedProductGrid";
import { Pagination } from "@/components/Pagination";
import { Button } from "@/components/ui/button";
import { Filter, SlidersHorizontal, X, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePagination } from "@/hooks/usePagination";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ProductGridSkeleton } from "@/components/ProductSkeleton";
import { useCart } from "@/hooks/useCart";
import { useQuery } from "@tanstack/react-query";
import { useImagePreload, queueImagePreload } from "@/hooks/useImagePreload";
import { SEOHead, generateWebPageSchema } from "@/components/SEOHead";
import { ProductFilters } from "@/components/ProductFilters";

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
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  // Filter States initialized from URL
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const cat = searchParams.get("category");
    if (!cat) return [];
    return cat.split(",").map(c => {
      if (c === "mens") return "Mens";
      if (c === "women") return "Women";
      if (c === "accessories") return "Accessories";
      if (c === "new-arrivals") return "New Arrivals";
      return c.split("-").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    });
  });

  const [priceRange, setPriceRange] = useState<[number, number]>(() => {
    const min = parseInt(searchParams.get("min") || "0");
    const max = parseInt(searchParams.get("max") || "1000");
    return [min, max];
  });

  const [selectedRatings, setSelectedRatings] = useState<number[]>(() => {
    const ratings = searchParams.get("rating");
    return ratings ? ratings.split(",").map(Number) : [];
  });

  const [availabilityFilter, setAvailabilityFilter] = useState<string>(() => {
    return searchParams.get("availability") || "all";
  });

  const [sortBy, setSortBy] = useState(() => {
    return searchParams.get("sort") || "featured";
  });

  const pagination = usePagination({ initialPageSize: 12 });
  const { addToCart } = useCart();

  // Fetch categories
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
    staleTime: 30 * 60 * 1000,
  });

  const categories = useMemo(() => {
    const dbCategories = categoriesData?.map(c => c.name) || [];
    return ["All", ...dbCategories];
  }, [categoriesData]);

  const searchQuery = searchParams.get("search") || "";

  // Update URL when filters change
  const updateUrl = useCallback(() => {
    const newParams = new URLSearchParams(searchParams);

    // Categories
    if (selectedCategories.length > 0) {
      newParams.set("category", selectedCategories.map(c => {
        if (c === "Mens") return "mens";
        if (c === "Women") return "women";
        if (c === "Accessories") return "accessories";
        if (c === "New Arrivals") return "new-arrivals";
        return c.toLowerCase().replace(/\s+/g, '-');
      }).join(","));
    } else {
      newParams.delete("category");
    }

    // Price
    if (priceRange[0] > 0) newParams.set("min", priceRange[0].toString());
    else newParams.delete("min");
    if (priceRange[1] < 1000) newParams.set("max", priceRange[1].toString());
    else newParams.delete("max");

    // Rating
    if (selectedRatings.length > 0) newParams.set("rating", selectedRatings.join(","));
    else newParams.delete("rating");

    // Availability
    if (availabilityFilter !== "all") newParams.set("availability", availabilityFilter);
    else newParams.delete("availability");

    // Sort
    if (sortBy !== "featured") newParams.set("sort", sortBy);
    else newParams.delete("sort");

    setSearchParams(newParams, { replace: true });
  }, [selectedCategories, priceRange, selectedRatings, availabilityFilter, sortBy, searchParams, setSearchParams]);

  // Effect to sync URL on filter changes
  useEffect(() => {
    updateUrl();
  }, [selectedCategories, priceRange, selectedRatings, availabilityFilter, sortBy]);

  // Query implementation
  const { data: productsData, isLoading: loading, error } = useQuery({
    queryKey: ['products', pagination.currentPage, pagination.pageSize, searchQuery, selectedCategories, priceRange, availabilityFilter, sortBy, selectedRatings],
    queryFn: async () => {
      let query = supabase
        .from("products")
        .select("*", { count: 'exact' });

      if (searchQuery) {
        query = query.or(`name.ilike.%${searchQuery}%,category.ilike.%${searchQuery}%`);
      }

      if (selectedCategories.length > 0 && !selectedCategories.includes("All")) {
        query = query.in('category', selectedCategories);
      }

      query = query.gte('price', priceRange[0]).lte('price', priceRange[1]);

      if (availabilityFilter === 'in-stock') query = query.gt('stock', 0);
      else if (availabilityFilter === 'out-of-stock') query = query.eq('stock', 0);

      // Sorting
      switch (sortBy) {
        case "price-low": query = query.order('price', { ascending: true }); break;
        case "price-high": query = query.order('price', { ascending: false }); break;
        case "newest": query = query.order('created_at', { ascending: false }); break;
        case "featured":
        default: query = query.order('created_at', { ascending: false }); break;
      }

      const from = pagination.getOffset();
      const to = from + pagination.getLimit() - 1;
      const { data, error, count } = await query.range(from, to);

      if (error) throw error;

      return {
        data: (data || []).map((p: any) => ({ ...p, price: Number(p.price) })) as Product[],
        count: count || 0
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  const products = productsData?.data || [];
  const totalCount = productsData?.count || 0;

  // Preload images
  const firstBatchImages = useMemo(() => {
    return products.slice(0, 6).map(p => p.image_url).filter((url): url is string => !!url);
  }, [products]);
  useImagePreload(firstBatchImages, { priority: "high" });

  useEffect(() => {
    const remainingImages = products.slice(6).map(p => p.image_url).filter((url): url is string => !!url);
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

  // Responsive check
  useEffect(() => {
    const checkDesktop = () => setIsDesktop(window.innerWidth >= 1024);
    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  // Filter Handlers
  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => {
      if (category === "All") return [];
      if (prev.includes(category)) return prev.filter(c => c !== category);
      return [...prev.filter(c => c !== "All"), category];
    });
    pagination.goToPage(1);
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setPriceRange([0, 1000]);
    setSelectedRatings([]);
    setAvailabilityFilter("all");
    setSortBy("featured");
    const newParams = new URLSearchParams();
    if (searchQuery) newParams.set("search", searchQuery);
    setSearchParams(newParams);
    toast.success("Filters cleared!");
    pagination.goToPage(1);
  };

  const activeFiltersCount = selectedCategories.length + selectedRatings.length + (availabilityFilter !== "all" ? 1 : 0) + ((priceRange[0] !== 0 || priceRange[1] !== 1000) ? 1 : 0);

  const seoTitle = useMemo(() => {
    if (searchQuery) return `Search: ${searchQuery} | LUXE Products`;
    if (selectedCategories.length === 1) return `${selectedCategories[0]} Fashion | LUXE Premium Collection`;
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
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center lg:text-left">
          <h1 className="text-5xl md:text-6xl font-display font-bold text-gray-800 mb-3 tracking-tight">
            {searchQuery ? (
              <>Results for "<span className="bg-gradient-to-r from-amber-600 to-pink-600 bg-clip-text text-transparent">{searchQuery}</span>"</>
            ) : "All Products"}
          </h1>
          <div className="flex flex-wrap items-center justify-center lg:justify-between gap-4">
            <p className="text-lg text-gray-600 font-light italic">
              Discovery: <strong>{totalCount}</strong> premium piece{totalCount !== 1 ? 's' : ''}
            </p>

            <Button
              variant="outline"
              size="lg"
              onClick={() => setShowFilters(!showFilters)}
              className="md:hidden bg-white/60 backdrop-blur-md border-amber-200 hover:bg-amber-50 rounded-xl"
            >
              <Filter className="h-5 w-5 mr-2" />
              Refine
              {activeFiltersCount > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gradient-to-r from-amber-500 to-pink-500 text-white font-bold">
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
                className={`fixed inset-0 z-50 pt-24 px-6 bg-white/95 backdrop-blur-2xl lg:relative lg:inset-auto lg:pt-0 lg:px-0 lg:w-80 lg:bg-transparent lg:shadow-none overflow-y-auto ${showFilters ? "block" : "hidden lg:block"}`}
              >
                <div className="flex items-center justify-between mb-8 lg:hidden">
                  <h2 className="text-2xl font-bold flex items-center gap-2">
                    <SlidersHorizontal className="h-6 w-6 text-amber-600" /> Refine
                  </h2>
                  <Button variant="ghost" size="icon" onClick={() => setShowFilters(false)} className="rounded-full h-12 w-12 hover:bg-amber-50">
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
                  toggleRating={(r) => setSelectedRatings(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])}
                  selectedSizes={[]}
                  toggleSize={() => { }}
                  clearFilters={clearFilters}
                  activeFiltersCount={activeFiltersCount}
                />
              </motion.aside>
            )}
          </AnimatePresence>

          <div className="flex-1">
            <div className="flex justify-end mb-8">
              <div className="relative group">
                <select
                  className="appearance-none bg-white/60 backdrop-blur-sm border border-white/50 rounded-xl px-6 py-3 pr-12 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all cursor-pointer hover:bg-white/80 shadow-sm"
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                >
                  <option value="featured">Luxury: Curated</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="newest">Collection: Newest</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none group-hover:text-amber-600 transition-colors" />
              </div>
            </div>

            {error && !loading && (
              <div className="text-center py-20 bg-red-50/50 rounded-3xl border border-red-100">
                <p className="text-red-600 mb-6 font-medium text-lg">Unable to load the collection</p>
                <Button onClick={() => window.location.reload()} variant="outline" className="border-red-200 text-red-600 hover:bg-red-100 rounded-xl px-8 py-6">Retry Connection</Button>
              </div>
            )}

            {loading && <ProductGridSkeleton count={pagination.pageSize} />}

            {!loading && !error && products.length > 0 && (
              <>
                <SmartProductGrid
                  products={products}
                  loading={false}
                  onAddToCart={(productId) => {
                    const product = products.find(p => p.id === productId);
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
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-24">
                <div className="bg-white/40 backdrop-blur-md rounded-[2.5rem] p-16 max-w-lg mx-auto border border-white/50 shadow-2xl">
                  <div className="w-20 h-20 bg-amber-100/50 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner">
                    <Filter className="h-10 w-10 text-amber-600/70" />
                  </div>
                  <h3 className="text-2xl font-display font-bold text-gray-800 mb-3">No matches found</h3>
                  <p className="text-gray-600 mb-10 leading-relaxed font-light">
                    We couldn't find any treasures matching your current selection. Try broadening your criteria.
                  </p>
                  <Button onClick={clearFilters} className="bg-gradient-to-r from-amber-500 to-pink-500 text-white font-bold shadow-xl hover:shadow-2xl hover:scale-105 transition-all rounded-2xl px-10 py-7 text-lg">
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
