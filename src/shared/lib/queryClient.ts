import { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { getErrorMessage } from "@/shared/lib/errors";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 1000 * 60 * 60,
      retry: (failureCount, error) => {
        const msg = error instanceof Error ? error.message : "";
        if (error instanceof Error && error.name === "AbortError") return false;
        if (msg.includes("JWT") || msg.includes("401") || msg.includes("403"))
          return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      refetchOnMount: "always",
      refetchOnReconnect: "always",
      networkMode: "offlineFirst",
    },
    mutations: {
      retry: false,
      networkMode: "online",
      onError: (error) => {
        logger.error("Mutation error", error);
        toast.error(getErrorMessage(error));
      },
    },
  },
});

/**
 * Invalidate all queries - useful after auth changes
 */
export function invalidateAllQueries() {
  queryClient.invalidateQueries();
}

/**
 * Clear all cached data - useful on logout
 */
export function clearQueryCache() {
  queryClient.clear();
}
