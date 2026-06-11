import { useCallback, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/AuthContext";
import { useRealtimeSubscription } from "@/features/products/hooks/useRealtimeSubscription";
import { logger } from "@/shared/lib/logger";
import { uuidSchema } from "@/shared/lib/validation/schemas";
import { trackAddToWishlist, formatProduct } from "@/shared/lib/analytics";
  
interface Favorite {
  id: string;
  user_id: string;
  product_id: string | null;
  created_at: string;
}

export const useFavorites = () => {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading } = useAuth();
  const authReady = isAuthenticated && !!user && !isLoading;
  const userId = user?.id;

  const favoritesQuery = useQuery({
    queryKey: ["user", userId, "favorites"],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return (data || []) as Favorite[];
    },
    enabled: authReady,
    staleTime: 60_000,
  });

  useRealtimeSubscription({
    channelName: `favorites:${userId ?? "none"}`,
    enabled: authReady,
    filter: {
      event: "*",
      schema: "public",
      table: "favorites",
      filter: `user_id=eq.${userId ?? "no-user"}`,
    },
    callback: () => {
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "favorites"],
      });
    },
  });

  const favorites = useMemo(
    () => favoritesQuery.data ?? [],
    [favoritesQuery.data],
  );

  const isFavorite = useCallback(
    (productId: string): boolean => {
      return favorites.some((fav) => fav.product_id === productId);
    },
    [favorites],
  );

  const addFavorite = useMutation({
    mutationFn: async (productId: string) => {
      if (!userId) throw new Error("Please login to add favorites");
      const validation = uuidSchema.safeParse(productId);
      if (!validation.success) throw new Error("Invalid product ID");

      const { error } = await supabase
        .from("favorites")
        .insert({ user_id: userId, product_id: productId });

      if (error) {
        if (error.code === "23505") return;
        throw error;
      }

      try {
        const { data: productData } = await supabase
          .from("products")
          .select("id, name, price, category")
          .eq("id", productId)
          .single();

        if (productData) {
          const product = formatProduct(productData, 1);
          trackAddToWishlist(product, productData.price);
        }
      } catch (err) {
        logger.error("Failed to track wishlist addition", err);
      }
    },
    onSuccess: () => {
      toast.success("Added to wishlist");
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "favorites"],
      });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to add to wishlist");
    },
  });

  const removeFavorite = useMutation({
    mutationFn: async (productId: string) => {
      if (!userId) throw new Error("Please login");
      const { error } = await supabase
        .from("favorites")
        .delete()
        .eq("user_id", userId)
        .eq("product_id", productId);

      if (error) throw error;
    },
    onMutate: async (productId) => {
      await queryClient.cancelQueries({
        queryKey: ["user", userId, "favorites"],
      });
      const previous = queryClient.getQueryData<Favorite[]>([
        "user",
        userId,
        "favorites",
      ]);
      queryClient.setQueryData<Favorite[]>(
        ["user", userId, "favorites"],
        (old) => (old ?? []).filter((fav) => fav.product_id !== productId),
      );
      return { previous };
    },
    onSuccess: () => {
      toast.success("Removed from wishlist");
    },
    onError: (_error, _productId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          ["user", userId, "favorites"],
          context.previous,
        );
      }
      toast.error("Failed to remove from wishlist");
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["user", userId, "favorites"],
      });
    },
  });

  const toggleFavorite = useCallback(
    async (productId: string): Promise<boolean> => {
      if (isFavorite(productId)) {
        return removeFavorite
          .mutateAsync(productId)
          .then(() => true)
          .catch(() => false);
      }
      return addFavorite
        .mutateAsync(productId)
        .then(() => true)
        .catch(() => false);
    },
    [isFavorite, removeFavorite, addFavorite],
  );

  return {
    favorites,
    loading: favoritesQuery.isLoading,
    isFavorite,
    addFavorite: addFavorite.mutate,
    removeFavorite: removeFavorite.mutate,
    toggleFavorite,
    favoriteCount: favorites.length,
    refetch: () => favoritesQuery.refetch(),
  };
};
