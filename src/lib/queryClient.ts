import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';

/**
 * Global error handler for React Query
 */
function handleQueryError(error: unknown) {
  const message = error instanceof Error ? error.message : 'An error occurred';
  
  // Don't show toast for abort errors (user navigation)
  if (error instanceof Error && error.name === 'AbortError') {
    return;
  }
  
  logger.error('Query error', error);
  toast.error(message);
}

/**
 * Global error handler for mutations
 */
function handleMutationError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Operation failed';
  logger.error('Mutation error', error);
  toast.error(message);
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: handleQueryError,
  }),
  mutationCache: new MutationCache({
    onError: handleMutationError,
  }),
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      retry: (failureCount, error) => {
        // Don't retry on 4xx errors
        if (error instanceof Error && error.message.includes('4')) {
          return false;
        }
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
      refetchOnMount: true,
      refetchOnReconnect: true,
      networkMode: 'online',
    },
    mutations: {
      retry: false,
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
