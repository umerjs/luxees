"use client";

import { useState, useEffect, useRef } from "react";
import {
  Search,
  X,
  TrendingUp,
  Clock,
  ArrowRight,
  Layers,
  Sparkles,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/shared/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/shared/hooks/useDebounce";
import { formatCurrency } from "@/shared/lib/utils";
import { logger } from "@/shared/lib/logger";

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

const sanitizeSearchQuery = (query: string): string => {
  let sanitized = query
    .replace(/[<>'"\\;(){}[\]]/g, "")
    .replace(/[%_]/g, "")
    .trim();
  if (sanitized.length > 100) sanitized = sanitized.substring(0, 100);
  return sanitized;
};

/* ────────────────────────────────────────────────────────────────
   Shared search logic hook
──────────────────────────────────────────────────────────────── */
function useSearchLogic(isOpen: boolean, onClose: () => void) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const saved = localStorage.getItem("recentSearches");
    if (saved) {
      try {
        setRecentSearches(JSON.parse(saved).slice(0, 5));
      } catch {
        localStorage.removeItem("recentSearches");
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
    if (!isOpen) setQuery("");
  }, [isOpen]);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (debouncedQuery.length < 2) {
        setSuggestions([]);
        return;
      }
      const sanitizedQuery = sanitizeSearchQuery(debouncedQuery);
      if (sanitizedQuery.length < 2) {
        setSuggestions([]);
        return;
      }
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from("products")
          .select(
            "id, name, category, price, sale_price, image_url, description",
          )
          .or(
            `name.ilike.%${sanitizedQuery}%,category.ilike.%${sanitizedQuery}%,description.ilike.%${sanitizedQuery}%`,
          )
          .gt("stock", 0)
          .limit(8);
        if (!error && data) setSuggestions(data);
      } catch (error) {
        logger.error("Error fetching suggestions:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchSuggestions();
  }, [debouncedQuery]);

  const saveRecentSearch = (searchTerm: string) => {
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
    const sanitized = sanitizeSearchQuery(searchTerm);
    if (sanitized.trim()) {
      saveRecentSearch(searchTerm.trim());
      router.push(`/products?q=${encodeURIComponent(searchTerm.trim())}`);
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
    router.push(`/products/${productId}`);
    setQuery("");
    onClose();
  };

  const handleCategoryClick = (category: string) => {
    router.push(`/products?category=${encodeURIComponent(category)}`);
    setQuery("");
    onClose();
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem("recentSearches");
  };

  const showSuggestions = isFocused || query.length > 0;

  return {
    query,
    setQuery,
    suggestions,
    recentSearches,
    isLoading,
    isFocused,
    setIsFocused,
    inputRef,
    handleSearch,
    handleSubmit,
    handleProductClick,
    handleCategoryClick,
    clearRecentSearches,
    showSuggestions,
  };
}

/* ────────────────────────────────────────────────────────────────
   Mobile full-screen search overlay
──────────────────────────────────────────────────────────────── */
const MobileSearchOverlay = ({ onClose }: { onClose: () => void }) => {
  const {
    query,
    setQuery,
    suggestions,
    recentSearches,
    isLoading,
    inputRef,
    handleSearch,
    handleSubmit,
    handleProductClick,
    handleCategoryClick,
    clearRecentSearches,
  } = useSearchLogic(true, onClose);

  const showContent = query.length > 0 || true;

  return (
    <motion.div
      initial={{ opacity: 0, y: "100%" }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 300 }}
      className="fixed inset-0 z-[70] flex flex-col bg-background/98 backdrop-blur-3xl"
    >
      {/* Gradient accent top */}
      <div className="absolute inset-x-0 top-0 h-1 bg-linear-to-r from-primary via-amber-400 to-orange-500" />
      {/* Background orb */}
      <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary/8 blur-3xl pointer-events-none" />

      {/* ── Header ── */}
      <div className="relative flex items-center gap-3 px-4 pt-5 pb-4 border-b border-border/20">
        <div className="flex-1">
          <p className="text-[10px] font-black uppercase tracking-[0.25em] text-primary mb-1">
            Search
          </p>
          <form onSubmit={handleSubmit}>
            <div className="relative flex items-center">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
              <input
                ref={inputRef}
                type="search"
                inputMode="search"
                placeholder="Search for anything..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-10 py-3.5 text-[16px] font-medium bg-muted/50 border border-border/40 rounded-2xl focus:outline-none focus:border-primary/50 focus:bg-background transition-all placeholder:text-muted-foreground/50"
                autoComplete="off"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-muted flex items-center justify-center"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
          </form>
        </div>
        <button
          onClick={onClose}
          className="shrink-0 h-11 px-4 rounded-2xl bg-muted/60 text-sm font-bold text-muted-foreground active:scale-95 transition-all"
        >
          Cancel
        </button>
      </div>

      {/* ── Content ── */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center gap-3 py-12">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            >
              <Sparkles className="h-5 w-5 text-primary" />
            </motion.div>
            <span className="text-sm font-medium text-muted-foreground">
              Searching...
            </span>
          </div>
        )}

        {/* Product Suggestions */}
        {!isLoading && suggestions.length > 0 && (
          <div className="p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground mb-3">
              Results
            </p>
            <div className="space-y-2">
              {suggestions.map((product, index) => (
                <motion.button
                  key={product.id}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.04 }}
                  onClick={() => handleProductClick(product.id, product.name)}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl bg-muted/40 hover:bg-linear-to-r hover:from-primary/8 hover:to-amber-500/5 active:scale-[0.98] transition-all border border-border/30"
                >
                  <div className="w-14 h-14 rounded-xl bg-muted overflow-hidden shrink-0 border border-border/30">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Search className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className="font-bold text-sm line-clamp-1">
                      {product.name}
                    </p>
                    <p className="text-[12px] text-muted-foreground mt-0.5">
                      {product.category}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      {product.sale_price ? (
                        <>
                          <span className="text-[13px] font-black text-primary">
                            {formatCurrency(product.sale_price)}
                          </span>
                          <span className="text-[11px] text-muted-foreground line-through">
                            {formatCurrency(product.price)}
                          </span>
                        </>
                      ) : (
                        <span className="text-[13px] font-black text-foreground">
                          {formatCurrency(product.price)}
                        </span>
                      )}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                </motion.button>
              ))}
            </div>
            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => handleSearch(query)}
              className="w-full mt-3 py-4 rounded-2xl bg-linear-to-r from-primary to-amber-600 text-white text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-primary/30"
            >
              See all results for "{query}"
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        )}

        {/* Empty state - no query */}
        {!isLoading && !query && (
          <div className="p-4 space-y-6">
            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3 w-3" />
                    Recent
                  </p>
                  <button
                    onClick={clearRecentSearches}
                    className="text-[11px] font-bold text-primary"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((search, index) => (
                    <motion.button
                      key={search}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => handleSearch(search)}
                      className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-muted/60 rounded-full border border-border/40 active:scale-95 transition-all"
                    >
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      {search}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}

            {/* Trending */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1.5 mb-3">
                <TrendingUp className="h-3 w-3" />
                Trending Now
              </p>
              <div className="flex flex-wrap gap-2">
                {trendingSearches.map((search, index) => (
                  <motion.button
                    key={search}
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.06 }}
                    onClick={() => handleSearch(search)}
                    className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium border border-border/50 hover:border-primary/40 bg-linear-to-r from-primary/5 to-amber-500/5 rounded-full active:scale-95 transition-all"
                  >
                    <TrendingUp className="h-3 w-3 text-primary" />
                    {search}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Categories */}
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-1.5 mb-3">
                <Layers className="h-3 w-3" />
                Browse Collections
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {popularCategories.map((category, index) => (
                  <motion.button
                    key={category.name}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.06 }}
                    onClick={() => handleCategoryClick(category.name)}
                    className="flex items-center gap-3 p-4 rounded-2xl bg-linear-to-br from-muted/70 to-muted/30 border border-border/30 active:scale-[0.97] transition-all text-left"
                  >
                    <span className="text-3xl">{category.icon}</span>
                    <span className="text-sm font-black">{category.name}</span>
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* No Results */}
        {!isLoading && query.length >= 2 && suggestions.length === 0 && (
          <div className="p-8 text-center">
            <div className="w-20 h-20 rounded-3xl bg-muted/60 flex items-center justify-center mx-auto mb-5">
              <Search className="h-9 w-9 text-muted-foreground" />
            </div>
            <p className="font-black text-lg mb-2">No results found</p>
            <p className="text-sm text-muted-foreground mb-6">
              Try a different keyword or browse our collections
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {popularCategories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => handleCategoryClick(category.name)}
                  className="px-4 py-2 text-sm font-bold bg-muted/60 border border-border/40 rounded-full active:scale-95 transition-all"
                >
                  {category.icon} {category.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {showContent && null}
    </motion.div>
  );
};

/* ────────────────────────────────────────────────────────────────
   Desktop drop-down search bar (unchanged behaviour)
──────────────────────────────────────────────────────────────── */
const DesktopSearchBar = ({ onClose }: { onClose: () => void }) => {
  const {
    query,
    setQuery,
    suggestions,
    recentSearches,
    isLoading,
    isFocused,
    setIsFocused,
    inputRef,
    handleSearch,
    handleSubmit,
    handleProductClick,
    handleCategoryClick,
    clearRecentSearches,
    showSuggestions,
  } = useSearchLogic(true, onClose);

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="overflow-hidden"
    >
      <div className="pb-4">
        <form onSubmit={handleSubmit} className="relative">
          <div className="flex items-center gap-2">
            <SearchInput
              ref={inputRef}
              placeholder="Search for treasures..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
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
              className="h-[52px] px-6 bg-linear-to-r from-amber-500 to-orange-500 text-white font-medium hover:from-amber-600 hover:to-orange-600 transition-all flex items-center gap-2 rounded-2xl shadow-lg shadow-orange-500/10"
            >
              <span className="hidden sm:inline">Search</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </div>
        </form>

        <AnimatePresence>
          {showSuggestions && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              onMouseDown={(e) => e.preventDefault()}
              className="mt-3 bg-background/95 backdrop-blur-xl border border-border/50 rounded-2xl shadow-2xl overflow-hidden"
            >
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

              {!isLoading && suggestions.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Suggestions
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
                        className="w-full flex items-center gap-3 p-2 hover:bg-linear-to-r hover:from-amber-500/10 hover:to-orange-500/10 rounded-xl transition-all group"
                      >
                        <div className="w-12 h-12 rounded-lg bg-muted overflow-hidden shrink-0">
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

              {!isLoading && !query && (
                <div className="p-4 space-y-6">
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
                            className="px-3 py-1.5 text-sm bg-muted hover:bg-linear-to-r hover:from-amber-500/20 hover:to-orange-500/20 rounded-full transition-all"
                          >
                            {search}
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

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
                          className="px-3 py-1.5 text-sm border border-border/50 hover:border-amber-500/50 hover:bg-linear-to-r hover:from-amber-500/10 hover:to-orange-500/10 rounded-full transition-all flex items-center gap-1.5"
                        >
                          <TrendingUp className="h-3 w-3 text-amber-500" />
                          {search}
                        </motion.button>
                      ))}
                    </div>
                  </div>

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
                          className="p-3 bg-linear-to-br from-muted to-muted/50 hover:from-amber-500/10 hover:to-orange-500/10 rounded-xl transition-all text-center group"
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

/* ────────────────────────────────────────────────────────────────
   Public export — routes to mobile overlay or desktop bar
──────────────────────────────────────────────────────────────── */
export const SearchBar = ({
  isOpen,
  onClose,
  isMobile = false,
}: SearchBarProps) => {
  if (isMobile) {
    return (
      <AnimatePresence>
        {isOpen && <MobileSearchOverlay onClose={onClose} />}
      </AnimatePresence>
    );
  }
  return <DesktopSearchBar onClose={onClose} />;
};
