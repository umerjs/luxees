import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { RealtimeChannel } from "@supabase/supabase-js";
import { useAuth } from "@/contexts/AuthContext";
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
  const { user, isAuthenticated, isLoading } = useAuth();
  const channelRef = useCallback((node: RealtimeChannel | null) => {
    if (node) {
      // Keep reference if needed
    }
  }, []);

  const fetchFavorites = useCallback(async (uid: string) => {
    try {
      // Don't set loading true here to avoid flickering on re-fetch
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
    let channel: RealtimeChannel | null = null;
    let mounted = true;

    const initializeFavorites = async () => {
      if (isLoading) return;

      if (isAuthenticated && user) {
        // Initial fetch
        if (mounted) {
          await fetchFavorites(user.id);
        }

        // Realtime subscription — use unique channel name to avoid "already subscribed" errors
        // when the effect re-runs before the previous channel is fully cleaned up
        const channelName = `favorites-changes-${user.id}-${Date.now()}`;
        channel = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'favorites',
              filter: `user_id=eq.${user.id}`
            },
            (payload) => {
              if (!mounted) return;

              if (payload.eventType === 'INSERT') {
                const newFav = payload.new as Favorite;
                setFavorites(prev => {
                  if (prev.some(f => f.product_id === newFav.product_id)) return prev;
                  return [newFav, ...prev];
                });
              } else if (payload.eventType === 'DELETE' && payload.old?.id) {
                setFavorites(prev => prev.filter(fav => fav.id !== payload.old.id));
              }
            }
          )
          .subscribe();
      } else {
        if (mounted) {
          setFavorites([]);
          setLoading(false);
        }
      }
    };

    initializeFavorites();

    return () => {
      mounted = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, user?.id, isLoading, fetchFavorites]);

  const isFavorite = useCallback((productId: string): boolean => {
    return favorites.some(fav => fav.product_id === productId);
  }, [favorites]);

  const addFavorite = useCallback(async (productId: string): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      toast.error("Please login to add favorites");
      return false;
    }

    // Validation
    const validation = uuidSchema.safeParse(productId);
    if (!validation.success) {
      toast.error("Invalid product ID");
      return false;
    }

    // Optimistic Update
    const tempId = crypto.randomUUID();
    const optimisticFavorite: Favorite = {
      id: tempId,
      user_id: user.id,
      product_id: productId,
      created_at: new Date().toISOString()
    };

    setIsOptimistic(true);
    setFavorites(prev => [optimisticFavorite, ...prev]);
    toast.success("Added to wishlist");

    try {
      const { error } = await supabase
        .from("favorites")
        .insert({ user_id: user.id, product_id: productId });

      if (error) {
        // Revert optimistic update
        setFavorites(prev => prev.filter(f => f.id !== tempId));

        if (error.code === '23505') {
          // It was actually already there, so we might want to fetch to sync
          await fetchFavorites(user.id);
          return true;
        }
        throw error;
      }

      // Track add to wishlist event
      try {
        const { data: productData } = await supabase
          .from('products')
          .select('id, name, price, category')
          .eq('id', productId)
          .single();

        if (productData) {
          const product = formatProduct(productData, 1);
          trackAddToWishlist(product, productData.price);
        }
      } catch (err) {
        // Don't fail the whole operation if analytics fails
        logger.error('Failed to track wishlist addition', err);
      }

      return true;
    } catch (error) {
      // Revert optimistic update
      setFavorites(prev => prev.filter(f => f.id !== tempId));
      logger.error("Error adding favorite", error);
      toast.error("Failed to add to wishlist");
      return false;
    } finally {
      setIsOptimistic(false);
    }
  }, [isAuthenticated, user, fetchFavorites]);

  const removeFavorite = useCallback(async (productId: string): Promise<boolean> => {
    if (!isAuthenticated || !user) {
      toast.error("Please login");
      return false;
    }

    // Snapshot for rollback
    const previousFavorites = [...favorites];

    // Optimistic Update
    setFavorites(prev => prev.filter(fav => fav.product_id !== productId));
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
      // Revert optimistic update
      setFavorites(previousFavorites);
      logger.error("Error removing favorite", error);
      toast.error("Failed to remove from wishlist");
      return false;
    }
  }, [isAuthenticated, user, favorites]);

  const toggleFavorite = useCallback(async (productId: string): Promise<boolean> => {
    return isFavorite(productId)
      ? removeFavorite(productId)
      : addFavorite(productId);
  }, [isFavorite, removeFavorite, addFavorite]);

  // State to track if an optimistic update is happening (optional, but good for debugging)
  const [isOptimistic, setIsOptimistic] = useState(false);

  return {
    favorites,
    loading,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    favoriteCount: favorites.length,
    refetch: user ? () => fetchFavorites(user.id) : () => { },
  };
};
