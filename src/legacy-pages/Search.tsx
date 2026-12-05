"use client";

import { useState, useEffect, type FormEvent, type ChangeEvent } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import { ProductCard } from "@/entities/product/ui/ProductCard";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Search as SearchIcon } from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { trackSearch } from "@/shared/lib/analytics";

interface SearchSuggestion {
  type: "category" | "product";
  value: string;
  id?: string;
  category?: string | null;
  image_url?: string | null;
}

interface SearchResultProduct {
  id: string;
  name: string;
  price: number;
  sale_price?: number | null;
  image_url: string | null;
  category: string;
  stock: number;
}

const Search = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname() || "/search";
  const setSearchParams = ({ q }: { q: string }) => {
    router.replace(`${pathname}?q=${encodeURIComponent(q)}`, { scroll: false });
  };
  const [searchQuery, setSearchQuery] = useState(searchParams?.get("q") || "");
  const [results, setResults] = useState<SearchResultProduct[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  // Related Search Autocomplete Logic
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSuggestions([]);
      setIsTyping(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsTyping(true);
      try {
        // Fetch matching products and categories in parallel for speed
        const [productsRes, categoriesRes] = await Promise.all([
          supabase
            .from("products")
            .select("id, name, category, image_url")
            .ilike("name", `%${searchQuery}%`)
            .limit(5),
          supabase
            .from("categories")
            .select("name")
            .ilike("name", `%${searchQuery}%`)
            .eq("active", true)
            .limit(3),
        ]);

        const combinedSuggestions = [
          ...(categoriesRes.data || []).map((c) => ({
            type: "category" as const,
            value: c.name,
          })),
          ...(productsRes.data || []).map((p) => ({
            type: "product" as const,
            value: p.name,
            id: p.id,
            category: p.category,
            image_url: p.image_url,
          })),
        ];

        setSuggestions(combinedSuggestions);
      } catch (err) {
        logger.error("Autocomplete error", err);
      } finally {
        setIsTyping(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Initial search from URL params
  useEffect(() => {
    const query = searchParams?.get("q");
    if (query) {
      setSearchQuery(query);
      performSearch(query);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const performSearch = async (query: string) => {
    if (!query.trim()) return;

    setIsSearching(true);
    setResults([]);

    try {
      const { data: products, error } = await supabase
        .from("products")
        .select("*")
        .or(
          `name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`,
        )
        .limit(100);

      if (error) throw error;
      if (products) {
        setResults(products);
      }
    } catch (error) {
      logger.error("Search error", error);
      toast.error("Search failed. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchParams({ q: searchQuery });
      trackSearch(searchQuery); // Track search event
      performSearch(searchQuery);
    }
  };

  const handleSuggestionClick = (suggestion: SearchSuggestion) => {
    const value = suggestion.value;
    setSearchQuery(value);
    setSearchParams({ q: value });
    performSearch(value);
    setSuggestions([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-linear-to-br from-amber-50 via-orange-50/50 to-amber-100">
      <Navigation />
      <main className="grow container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-display font-bold text-muted-foreground mb-4 tracking-tight">
              Search Products
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto font-light">
              Find exactly what you're looking for in our curated collection of
              luxury fashion.
            </p>
          </div>

          <div className="max-w-2xl mx-auto mb-16 px-4">
            <form onSubmit={handleSearch} className="relative">
              <div className="flex gap-3">
                <div className="grow relative group">
                  <Input
                    type="search"
                    placeholder="Enter keywords..."
                    value={searchQuery}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setSearchQuery(e.target.value)
                    }
                    className="h-14 px-6 rounded-2xl border-white bg-white/60 backdrop-blur-xl shadow-sm focus:ring-amber-500/20 transition-all text-lg"
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 flex items-center gap-3">
                    {isTyping && (
                      <div className="h-4 w-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                    )}
                    <SearchIcon className="h-5 w-5 text-muted-foreground group-focus-within:text-amber-500 transition-colors" />
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={isSearching}
                  className="h-14 px-8 rounded-2xl bg-linear-to-r from-amber-500 to-orange-500 text-white font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all text-base"
                >
                  {isSearching ? "Searching..." : "Search"}
                </Button>
              </div>

              {/* Suggestions Dropdown */}
              <AnimatePresence>
                {suggestions.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute z-50 top-full left-0 right-0 mt-3 bg-white/80 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/50 overflow-hidden"
                  >
                    <div className="p-3">
                      {suggestions.map((item, index: number) => (
                        <button
                          key={index}
                          onClick={() => handleSuggestionClick(item)}
                          className="w-full flex items-center gap-4 p-3 hover:bg-amber-500/10 rounded-2xl transition-all group text-left"
                        >
                          {item.type === "category" ? (
                            <div className="h-10 w-10 bg-amber-500/10 rounded-xl flex items-center justify-center">
                              <SearchIcon className="h-5 w-5 text-amber-600" />
                            </div>
                          ) : item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.value}
                              className="h-10 w-10 object-cover rounded-xl shadow-sm"
                            />
                          ) : (
                            <div className="h-10 w-10 bg-secondary rounded-xl flex items-center justify-center">
                              <SearchIcon className="h-5 w-5 text-muted-foreground" />
                            </div>
                          )}
                          <div>
                            <p className="font-semibold text-muted-foreground group-hover:text-amber-700 transition-colors">
                              {item.value}
                            </p>
                            <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">
                              {item.type === "category"
                                ? "Collection"
                                : item.category}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          {/* Results count */}
          {searchQuery && !isSearching && (
            <div className="mb-8 px-2">
              <p className="text-muted-foreground font-medium">
                {results.length}{" "}
                {results.length === 1 ? "treasure" : "treasures"} found for "
                {searchQuery}"
              </p>
            </div>
          )}

          {/* Search Results */}
          {results.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {results.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={Number(product.sale_price ?? product.price)}
                  originalPrice={
                    product.sale_price ? Number(product.price) : undefined
                  }
                  imageUrl={product.image_url}
                  category={product.category}
                  stock={product.stock}
                />
              ))}
            </div>
          ) : (
            searchQuery &&
            !isSearching && (
              <div className="text-center py-20 px-4">
                <div className="bg-white/40 backdrop-blur-md rounded-3xl p-12 max-w-md mx-auto border border-white/50 shadow-xl">
                  <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                    <SearchIcon className="h-8 w-8 text-amber-500/70" />
                  </div>
                  <h3 className="text-xl font-bold text-muted-foreground mb-2">
                    No results found
                  </h3>
                  <p className="text-muted-foreground">
                    We couldn't find anything matching your search. Try
                    different keywords or browse our categories.
                  </p>
                </div>
              </div>
            )
          )}

          {/* Loading state */}
          {isSearching && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[...Array(8)].map((_, i) => (
                <div
                  key={i}
                  className="h-100 bg-white/40 animate-pulse rounded-3xl"
                />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Search;
