import { useState, useCallback, useRef, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { productCache } from "@/lib/productCache";

interface AISearchResult {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  stock: number;
  sale_price: number | null;
  matchReason: string;
  relevanceScore: number;
}

interface AISearchResponse {
  results: AISearchResult[];
  mode: "suggestions" | "semantic" | "recommendations" | "text";
  aiEnabled: boolean;
  intent?: string;
}

type SearchMode = "suggestions" | "semantic" | "recommendations";

interface UseAISearchOptions {
  debounceMs?: number;
  cacheMinutes?: number;
}

export const useAISearch = (options: UseAISearchOptions = {}) => {
  const { debounceMs = 300, cacheMinutes = 5 } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AISearchResult[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [intent, setIntent] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const search = useCallback(
    async (query: string, mode: SearchMode = "suggestions", limit: number = 6) => {
      // Clear previous timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      // Cancel previous request
      abortControllerRef.current?.abort();

      if (!query || query.trim().length < 2) {
        setResults([]);
        setError(null);
        setIntent(null);
        return;
      }

      const trimmedQuery = query.trim();
      const cacheKey = `ai-search:${mode}:${trimmedQuery}:${limit}`;

      // Check cache first
      const cached = productCache.get<AISearchResponse>(cacheKey);
      if (cached) {
        setResults(cached.results);
        setAiEnabled(cached.aiEnabled);
        setIntent(cached.intent || null);
        return;
      }

      // Debounce the search
      return new Promise<void>((resolve) => {
        debounceTimeoutRef.current = setTimeout(async () => {
          setIsLoading(true);
          setError(null);

          abortControllerRef.current = new AbortController();

          try {
            const { data, error: fnError } = await supabase.functions.invoke<AISearchResponse>(
              "ai-search",
              {
                body: { query: trimmedQuery, mode, limit },
              }
            );

            if (fnError) {
              throw new Error(fnError.message || "Search failed");
            }

            if (data) {
              setResults(data.results || []);
              setAiEnabled(data.aiEnabled);
              setIntent(data.intent || null);

              // Cache the results
              productCache.set(cacheKey, data, cacheMinutes * 60 * 1000);
            }
          } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
              // Request was cancelled, ignore
              return;
            }
            console.error("[useAISearch] Error:", err);
            setError(err instanceof Error ? err.message : "Search failed");
            setResults([]);
          } finally {
            setIsLoading(false);
            resolve();
          }
        }, debounceMs);
      });
    },
    [debounceMs, cacheMinutes]
  );

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
    setIntent(null);
    abortControllerRef.current?.abort();
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
  }, []);

  return {
    search,
    clearResults,
    results,
    isLoading,
    error,
    aiEnabled,
    intent,
  };
};
