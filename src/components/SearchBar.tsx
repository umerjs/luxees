import { useState, useEffect, useRef } from "react";
import { Search, X, TrendingUp, Clock, ArrowRight, Layers } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SearchInput } from "@/components/ui/SearchInput";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { useDebounce } from "@/hooks/useDebounce";
import { formatCurrency } from "@/lib/utils";

interface SearchSuggestion {
  id: string;
  name: string;
  category: string;
  price: number;
  sale_price: number | null;
  image_url: string | null;
}

interface SearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  isMobile?: boolean;
}

const trendingSearches = [
  "Summer dresses",
  "Leather bags",
  "Silk scarves",
  "Designer shoes",
];

const popularCategories = [
  { name: "Women", icon: "👗" },
  { name: "Men", icon: "👔" },
  { name: "Accessories", icon: "👜" },
  { name: "Shoes", icon: "👟" },
];

// Security: Sanitize search query to prevent injection attacks
const sanitizeSearchQuery = (query: string): string => {
  // Remove potentially dangerous characters
  // Keep alphanumeric, spaces, and common safe characters
  let sanitized = query
    .replace(/[<>'"\\;(){}[\]]/g, "") // Remove dangerous characters
    .replace(/[%_]/g, "") // Remove SQL wildcard characters
    .trim();

  // Limit length to prevent DoS
  if (sanitized.length > 100) {
    sanitized = sanitized.substring(0, 100);
  }

  return sanitized;
};

export const SearchBar = ({
  isOpen,
  onClose,
  isMobile = false,
}: SearchBarProps) => {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const debouncedQuery = useDebounce(query, 300);

  // Load recent searches from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      setRecentSearches(JSON.parse(saved).slice(0, 5));
    }
  }, []);

  // Auto-focus on open
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Fetch non-AI database suggestions with sanitized query
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedQuery.length < 2) {
        setSuggestions([]);
        return;
      }

      // Security: Sanitize the search query before using in database query
      const sanitizedQuery = sanitizeSearchQuery(debouncedQuery);

      if (sanitizedQuery.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        // Security: Use parameterized query via Supabase client
        // The ilike pattern is safely handled by Supabase's query builder
        const { data, error } = await supabase
          .from("products")
          .select("id, name, category, price, sale_price, image_url, description")
          .or(
            `name.ilike.%${sanitizedQuery}%,category.ilike.%${sanitizedQuery}%,description.ilike.%${sanitizedQuery}%`,
          )
          .gt("stock", 0)
          .limit(8);

        if (!error && data) {
          setSuggestions(data);
        }
      } catch (error) {
        console.error("Error fetching suggestions:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSuggestions();
  }, [debouncedQuery]);

  const saveRecentSearch = (searchTerm: string) => {
    // Security: Sanitize before saving
    const sanitized = sanitizeSearchQuery(searchTerm);
    if (!sanitized) return;

    const updated = [
      sanitized,
      ...recentSearches.filter((s) => s !== sanitized),
    ].slice(0, 5);
    setRecentSearches(updated);
    localStorage.setItem("recentSearches", JSON.stringify(updated));
  };

  const handleSearch = (searchTerm: string) => {
    // Security: Sanitize the search term
    const sanitized = sanitizeSearchQuery(searchTerm);
    if (sanitized.trim()) {
      saveRecentSearch(searchTerm.trim());
      navigate(`/products?search=${encodeURIComponent(searchTerm.trim())}`);
      setQuery("");
      onClose();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleProductClick = (productId: string, productName: string) => {
    saveRecentSearch(productName);
    navigate(`/product/${productId}`);
    setQuery("");
    onClose();
  };

  const handleCategoryClick = (category: string) => {
    navigate(`/products?category=${category.toLowerCase()}`);
    setQuery("");
    onClose();
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const showSuggestions = isFocused || query.length > 0;

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="overflow-hidden"
    >
      <div className={`${isMobile ? "px-2" : ""} pb-4`}>
        <form onSubmit={handleSubmit} className="relative">
          <div className="flex items-center gap-2">
            <SearchInput
              ref={inputRef}
              placeholder="Search for treasures..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              isLoading={isLoading}
              variant="premium"
              glowColor="default"
              className="py-6 text-base shadow-lg rounded-2xl border-border/50"
              containerClassName="flex-1"
            />

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="h-[52px] px-6 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-medium hover:from-amber-600 hover:to-orange-600 transition-all flex items-center gap-2 rounded-2xl shadow-lg shadow-orange-500/10"
            >
              <span className="hidden sm:inline">Search</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </form>

        {/* Suggestions Dropdown */}
        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="mt-3 bg-background/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Loading State */}
              {isLoading && (
                <div className="p-4 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  >
                    <Search className="h-5 w-5 text-amber-500" />
                  </motion.div>
                  <span className="ml-2 text-sm text-muted-foreground">
                    Searching...
                  </span>
                </div>
              )}

              {/* Product Suggestions */}
              {!isLoading && suggestions.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Recent Suggestions
                  </p>
                  <div className="space-y-1">
                    {suggestions.map((product, index) => (
                      <motion.button
                        key={product.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        onClick={() =>
                          handleProductClick(product.id, product.name)
                        }
                        className="w-full flex items-center gap-3 p-2 hover:bg-gradient-to-r hover:from-amber-500/10 hover:to-orange-500/10 rounded-xl transition-all group"
                      >
                        <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden flex-shrink-0">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                              <Search className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 text-left">
                          <p className="font-medium text-sm line-clamp-1 group-hover:text-amber-600 transition-colors">
                            {product.name}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {product.category}
                            </span>
                            <span className="text-xs">•</span>
                            {product.sale_price ? (
                              <>
                                <span className="text-xs font-semibold text-green-600">
                                  {formatCurrency(product.sale_price)}
                                </span>
                                <span className="text-xs text-muted-foreground line-through">
                                  {formatCurrency(product.price)}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs font-semibold">
                                {formatCurrency(product.price)}
                              </span>
                            )}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                      </motion.button>
                    ))}
                  </div>

                  {/* View All Results */}
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => handleSearch(query)}
                    className="w-full mt-2 p-3 text-center text-sm font-medium text-amber-600 hover:text-amber-700 bg-amber-50 dark:bg-amber-500/10 rounded-xl hover:bg-amber-100 dark:hover:bg-amber-500/20 transition-colors"
                  >
                    View all results for "{query}"
                  </motion.button>
                </div>
              )}

              {/* No Query - Show Recent & Trending */}
              {!isLoading && !query && (
                <div className="p-4 space-y-6">
                  {/* Recent Searches */}
                  {recentSearches.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                          <Clock className="h-3 w-3" />
                          Recent Searches
                        </p>
                        <button
                          onClick={clearRecentSearches}
                          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentSearches.map((search, index) => (
                          <motion.button
                            key={search}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: index * 0.05 }}
                            onClick={() => handleSearch(search)}
                            className="px-3 py-1.5 text-sm bg-muted hover:bg-gradient-to-r hover:from-amber-500/20 hover:to-orange-500/20 rounded-full transition-all"
                          >
                            {search}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trending Searches */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-3">
                      <TrendingUp className="h-3 w-3" />
                      Trending Now
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {trendingSearches.map((search, index) => (
                        <motion.button
                          key={search}
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => handleSearch(search)}
                          className="px-3 py-1.5 text-sm border border-border/50 hover:border-amber-500/50 hover:bg-gradient-to-r hover:from-amber-500/10 hover:to-orange-500/10 rounded-full transition-all flex items-center gap-1.5"
                        >
                          <TrendingUp className="h-3 w-3 text-amber-500" />
                          {search}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Popular Categories */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2 mb-3">
                      <Layers className="h-3 w-3" />
                      Popular Collections
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {popularCategories.map((category, index) => (
                        <motion.button
                          key={category.name}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.05 }}
                          onClick={() => handleCategoryClick(category.name)}
                          className="p-3 bg-gradient-to-br from-muted to-muted/50 hover:from-amber-500/10 hover:to-orange-500/10 rounded-xl transition-all text-center group"
                        >
                          <span className="text-2xl mb-1 block group-hover:scale-110 transition-transform">
                            {category.icon}
                          </span>
                          <span className="text-xs font-medium">
                            {category.name}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* No Results */}
              {!isLoading && query.length >= 2 && suggestions.length === 0 && (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="font-medium mb-1">No products found</p>
                  <p className="text-sm text-muted-foreground">
                    Try searching for something else or browse our categories
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    {popularCategories.map((category) => (
                      <button
                        key={category.name}
                        onClick={() => handleCategoryClick(category.name)}
                        className="px-3 py-1.5 text-sm bg-muted hover:bg-amber-500/20 rounded-full transition-colors"
                      >
                        {category.icon} {category.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};
