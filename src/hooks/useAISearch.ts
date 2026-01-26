import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useDebounce } from "./useDebounce";
import { productCache } from "@/lib/productCache";

interface AISearchProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  sale_price: number | null;
  image_url: string | null;
  matchReason?: string;
  matchScore?: number;
  relevanceScore?: number;
}

interface SemanticSearchResult {
  matches: AISearchProduct[];
  suggestions: string[];
  didYouMean: string | null;
}

interface UseAISearchOptions {
  debounceMs?: number;
  minQueryLength?: number;
  maxResults?: number;
}

interface UseAISearchReturn {
  suggestions: AISearchProduct[];
  semanticResults: SemanticSearchResult | null;
  isLoading: boolean;
  isAIPowered: boolean;
  error: string | null;
  search: (query: string, action?: "suggestions" | "semantic" | "recommendations") => Promise<void>;
  clearResults: () => void;
}

const AI_SEARCH_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export function useAISearch(options: UseAISearchOptions = {}): UseAISearchReturn {
  const {
    minQueryLength = 2,
    maxResults = 6,
  } = options;

  const [suggestions, setSuggestions] = useState<AISearchProduct[]>([]);
  const [semanticResults, setSemanticResults] = useState<SemanticSearchResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAIPowered, setIsAIPowered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const search = useCallback(async (
    query: string,
    action: "suggestions" | "semantic" | "recommendations" = "suggestions"
  ) => {
    // Clear previous results if query is too short
    if (query.length < minQueryLength) {
      setSuggestions([]);
      setSemanticResults(null);
      setError(null);
      return;
    }

    // Check cache first
    const cacheKey = `ai-search:${action}:${query.toLowerCase().trim()}`;
    const cachedResult = productCache.get<any>(cacheKey);
    if (cachedResult) {
      if (action === "suggestions") {
        setSuggestions(cachedResult.data || []);
      } else {
        setSemanticResults(cachedResult.data || null);
      }
      setIsAIPowered(cachedResult.aiPowered || false);
      return;
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: functionError } = await supabase.functions.invoke('ai-search', {
        body: {
          query: query.trim(),
          action,
          limit: maxResults,
        },
      });

      if (functionError) {
        throw new Error(functionError.message);
      }

      if (!data?.success) {
        throw new Error(data?.error || "Search failed");
      }

      // Cache the result
      productCache.set(cacheKey, data, AI_SEARCH_CACHE_TTL);

      setIsAIPowered(data.aiPowered || false);

      if (action === "suggestions") {
        setSuggestions(data.data || []);
        setSemanticResults(null);
      } else {
        setSemanticResults(data.data || null);
        setSuggestions([]);
      }

    } catch (err: any) {
      // Don't set error for aborted requests
      if (err.name === 'AbortError') return;
      
      console.error("AI Search error:", err);
      setError(err.message || "Search failed");
      
      // Clear results on error
      setSuggestions([]);
      setSemanticResults(null);
    } finally {
      setIsLoading(false);
    }
  }, [minQueryLength, maxResults]);

  const clearResults = useCallback(() => {
    setSuggestions([]);
    setSemanticResults(null);
    setError(null);
    setIsAIPowered(false);
  }, []);

  return {
    suggestions,
    semanticResults,
    isLoading,
    isAIPowered,
    error,
    search,
    clearResults,
  };
}
