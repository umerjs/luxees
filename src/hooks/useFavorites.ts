import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeSubscription } from "@/hooks/useRealtimeSubscription";
import { logger } from "@/lib/logger";
import { uuidSchema } from "@/lib/validation/schemas";
import { trackAddToWishlist, formatProduct } from "@/lib/analytics";

interface Favorite {
  id: string;
  user_id: string;
  product_id: string | null;
  created_at: string;
}

export const useFavorites = () => {
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOptimistic, setIsOptimistic] = useState(false);
  const { user, isAuthenticated, isLoading } = useAuth();

  const authReady = isAuthenticated && !!user && !isLoading;

  const fetchFavorites = useCallback(async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from("favorites")
        .select("*")
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (error) {
        logger.error("Error fetching favorites", error);
        return;
      }

      setFavorites(data || []);
    } catch (error) {
      logger.error("Error fetching favorites", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoading) return;

    if (authReady && user) {
      fetchFavorites(user.id);
    } else {
      setFavorites([]);
      setLoading(false);
    }
  }, [authReady, isLoading, user, fetchFavorites]);

  useRealtimeSubscription({
    channelName: `favorites:${user?.id ?? "none"}`,
    enabled: authReady,
    filter: {
      event: "*",
      schema: "public",
      table: "favorites",
      filter: `user_id=eq.${user?.id ?? "no-user"}`,
    },
    callback: (payload) => {
      if (payload.eventType === "INSERT") {
        const newFav = payload.new as Favorite;
        setFavorites((prev) => {
          if (prev.some((f) => f.product_id === newFav.product_id)) return prev;
          return [newFav, ...prev];
        });
      } else if (payload.eventType === "DELETE" && payload.old?.id) {
        setFavorites((prev) => prev.filter((fav) => fav.id !== payload.old.id));
      }
    },
  });

  const isFavorite = useCallback(
    (productId: string): boolean => {
      return favorites.some((fav) => fav.product_id === productId);
    },
    [favorites]
  );

  const addFavorite = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!isAuthenticated || !user) {
        toast.error("Please login to add favorites");
        return false;
      }

      const validation = uuidSchema.safeParse(productId);
      if (!validation.success) {
        toast.error("Invalid product ID");
        return false;
      }

      const tempId = crypto.randomUUID();
      const optimisticFavorite: Favorite = {
        id: tempId,
        user_id: user.id,
        product_id: productId,
        created_at: new Date().toISOString(),
      };

      setIsOptimistic(true);
      setFavorites((prev) => [optimisticFavorite, ...prev]);
      toast.success("Added to wishlist");

      try {
        const { error } = await supabase
          .from("favorites")
          .insert({ user_id: user.id, product_id: productId });

        if (error) {
          setFavorites((prev) => prev.filter((f) => f.id !== tempId));

          if (error.code === "23505") {
            await fetchFavorites(user.id);
            return true;
          }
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

        return true;
      } catch (error) {
        setFavorites((prev) => prev.filter((f) => f.id !== tempId));
        logger.error("Error adding favorite", error);
        toast.error("Failed to add to wishlist");
        return false;
      } finally {
        setIsOptimistic(false);
      }
    },
    [isAuthenticated, user, fetchFavorites]
  );

  const removeFavorite = useCallback(
    async (productId: string): Promise<boolean> => {
      if (!isAuthenticated || !user) {
        toast.error("Please login");
        return false;
      }

      const previousFavorites = [...favorites];

      setFavorites((prev) => prev.filter((fav) => fav.product_id !== productId));
      toast.success("Removed from wishlist");

      try {
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("product_id", productId);

        if (error) throw error;
        return true;
      } catch (error) {
        setFavorites(previousFavorites);
        logger.error("Error removing favorite", error);
        toast.error("Failed to remove from wishlist");
        return false;
      }
    },
    [isAuthenticated, user, favorites]
  );

  const toggleFavorite = useCallback(
    async (productId: string): Promise<boolean> => {
      return isFavorite(productId)
        ? removeFavorite(productId)
        : addFavorite(productId);
    },
    [isFavorite, removeFavorite, addFavorite]
  );

  return {
    favorites,
    loading,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    favoriteCount: favorites.length,
    refetch: user ? () => fetchFavorites(user.id) : () => {},
  };
};
