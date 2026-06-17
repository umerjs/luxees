// DEPRECATED — use CartContext (`@/app/providers/CartContext`) for cart state
import { useEffect, useCallback, useMemo, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { localStorage, STORAGE_KEYS } from "@/shared/lib/storage";
import { useAuth } from "@/app/providers/AuthContext";
import { logger } from "@/shared/lib/logger";
import { cartItemSchema, validateInput } from "@/shared/lib/validation/schemas";

export interface CartItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
  product?: {
    id: string;
    name: string;
    price: number;
    image_url: string | null;
    category: string | null;
  };
  variant?: {
    id: string;
    size: string | null;
    color: string | null;
    price_adjustment: number | null;
  } | null;
}

interface GuestCartItem {
  product_id: string;
  variant_id: string | null;
  quantity: number;
}

// Storage helpers
const getGuestCart = (): GuestCartItem[] => {
  return localStorage.getJSON<GuestCartItem[]>(STORAGE_KEYS.GUEST_CART, []);
};

const saveGuestCart = (items: GuestCartItem[]): void => {
  localStorage.setJSON(STORAGE_KEYS.GUEST_CART, items);
};

const clearGuestCart = (): void => {
  localStorage.removeItem(STORAGE_KEYS.GUEST_CART);
};

export const useCart = () => {
  const queryClient = useQueryClient();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const userId = isAuthenticated && user ? user.id : null;
  const lastCartOp = useRef<Promise<void>>(Promise.resolve());
  const cartChannelRef = useRef<RealtimeChannel | null>(null);

  const serializedCartOp = useCallback(
    async <T>(fn: () => Promise<T>): Promise<T> => {
      const prev = lastCartOp.current;
      const result = new Promise<T>((resolve, reject) => {
        lastCartOp.current = prev
          .then(
            () => fn().then(resolve, reject),
            () => fn().then(resolve, reject),
          )
          .catch(() => {
            // Silently handle errors to prevent unhandled promise rejections
          });
      });
      return result;
    },
    [],
  );

  const cartQueryKey = useMemo(
    () => (userId ? ["cart", userId] : ["cart", "guest"]),
    [userId],
  );

  // Auth user cart fetch
  const fetchCartItems = useCallback(
    async (uid: string): Promise<CartItem[]> => {
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          `
        id,
        product_id,
        variant_id,
        quantity,
        product:products!cart_items_product_id_fkey (
          id,
          name,
          price,
          image_url,
          category
        ),
        variant:product_variants!cart_items_variant_id_fkey (
          id,
          size,
          color,
          price_adjustment
        )
      `,
        )
        .eq("user_id", uid);

      if (error) throw error;
      return (data || []) as CartItem[];
    },
    [],
  );

  // Guest cart fetch
  const loadGuestCart = useCallback(async (): Promise<CartItem[]> => {
    const guestItems = getGuestCart();
    if (guestItems.length === 0) return [];

    const productIds = [...new Set(guestItems.map((item) => item.product_id))];
    const variantIds = guestItems
      .map((item) => item.variant_id)
      .filter((id): id is string => id !== null);

    const [productsResult, variantsResult] = await Promise.all([
      supabase
        .from("products")
        .select("id, name, price, image_url, category")
        .in("id", productIds),
      variantIds.length > 0
        ? supabase
            .from("product_variants")
            .select("id, size, color, price_adjustment")
            .in("id", variantIds)
        : Promise.resolve({
            data: [] as {
              id: string;
              size: string | null;
              color: string | null;
              price_adjustment: number | null;
            }[],
            error: null,
          }),
    ]);

    if (productsResult.error) throw productsResult.error;
    if (variantsResult.error) throw variantsResult.error;

    const products = productsResult.data || [];
    const variants = variantsResult.data || [];

    return guestItems.map((item, index) => {
      const product = products.find((p) => p.id === item.product_id);
      const variant = variants.find((v) => v.id === item.variant_id);
      return {
        id: `guest_${index}`,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        product,
        variant: variant || null,
      } as CartItem;
    });
  }, []);

  const cartQuery = useQuery({
    queryKey: cartQueryKey,
    queryFn: async () => {
      if (userId) {
        return fetchCartItems(userId);
      }
      return loadGuestCart();
    },
    enabled: !authLoading,
    staleTime: 0,
  });

  // Realtime subscription for auth user cart (per-instance, cleaned up on unmount)
  useEffect(() => {
    if (!userId) return;

    // Clean up any previous subscription before creating a new one
    if (cartChannelRef.current) {
      supabase.removeChannel(cartChannelRef.current);
      cartChannelRef.current = null;
    }

    try {
      const channel = supabase
        .channel(`cart-changes-${userId}-${crypto.randomUUID()}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cart_items",
            filter: `user_id=eq.${userId}`,
          },
          () => {
            queryClient.invalidateQueries({ queryKey: ["cart", userId] });
          },
        )
        .subscribe();

      cartChannelRef.current = channel;
    } catch (err) {
      logger.error("Failed to set up cart realtime subscription", err);
    }

    return () => {
      if (cartChannelRef.current) {
        supabase.removeChannel(cartChannelRef.current);
        cartChannelRef.current = null;
      }
    };
  }, [userId, queryClient]);

  const syncGuestCartToDatabase = useCallback(
    async (uid: string) => {
      const guestItems = getGuestCart();
      if (guestItems.length === 0) return;

      try {
        const productIds = guestItems
          .filter((i) => !i.variant_id)
          .map((i) => i.product_id);
        const variantIds = guestItems
          .filter((i) => i.variant_id)
          .map((i) => i.variant_id)
          .filter((id): id is string => id != null);

        const productsMap = new Map<string, { id: string; stock: number }>();
        const variantsMap = new Map<string, { id: string; stock: number }>();

        if (productIds.length > 0) {
          const { data } = await supabase
            .from("products")
            .select("id, stock")
            .in("id", productIds);
          data?.forEach((p) => productsMap.set(p.id, p));
        }
        if (variantIds.length > 0) {
          const { data } = await supabase
            .from("product_variants")
            .select("id, stock")
            .in("id", variantIds);
          data?.forEach((v) => variantsMap.set(v.id, v));
        }

        const { data: existingItems, error: fetchError } = await supabase
          .from("cart_items")
          .select("id, product_id, variant_id, quantity")
          .eq("user_id", uid);

        if (fetchError) throw fetchError;

        const existingMap = new Map<string, { id: string; quantity: number }>();
        existingItems?.forEach((item) => {
          const key = `${item.product_id}:${item.variant_id || ""}`;
          existingMap.set(key, item);
        });

        interface CartUpdate {
          id: string;
          quantity: number;
          updated_at: string;
        }
        const updates: CartUpdate[] = [];
        const inserts: Array<{
          user_id: string;
          product_id: string;
          variant_id: string | null;
          quantity: number;
        }> = [];
        let hadInvalidItems = false;

        for (const guestItem of guestItems) {
          const isVariant = !!guestItem.variant_id;
          const availableStock =
            isVariant && guestItem.variant_id
              ? variantsMap.get(guestItem.variant_id)?.stock
              : productsMap.get(guestItem.product_id)?.stock;

          if (availableStock === undefined || availableStock <= 0) {
            logger.warn(
              "Discarding guest cart item due to lack of stock or availability",
              { guestItem },
            );
            hadInvalidItems = true;
            continue;
          }

          const validQuantity = Math.min(guestItem.quantity, availableStock);
          const key = `${guestItem.product_id}:${guestItem.variant_id || ""}`;
          const existing = existingMap.get(key);

          if (existing) {
            const newQty = Math.min(
              existing.quantity + validQuantity,
              availableStock,
            );
            updates.push({
              id: existing.id,
              quantity: newQty,
              updated_at: new Date().toISOString(),
            });
          } else {
            inserts.push({
              user_id: uid,
              product_id: guestItem.product_id,
              variant_id: guestItem.variant_id,
              quantity: validQuantity,
            });
          }
        }

        if (updates.length === 0 && inserts.length === 0) {
          clearGuestCart();
          if (hadInvalidItems) {
            toast.error("Items in your guest cart were no longer available.");
          }
          return;
        }

        // Perform batch operations for updates
        for (const update of updates) {
          const { error } = await supabase
            .from("cart_items")
            .update({
              quantity: update.quantity,
              updated_at: update.updated_at,
            })
            .eq("id", update.id);
          if (error) throw error;
        }

        // Perform batch insert for new items
        if (inserts.length > 0) {
          const { error } = await supabase.from("cart_items").insert(inserts);
          if (error) throw error;
        }

        clearGuestCart();
        if (hadInvalidItems) {
          toast.info(
            "Cart synced successfully, but some unavailable items were removed.",
          );
        } else {
          toast.success("Cart synced successfully!");
        }

        queryClient.invalidateQueries({ queryKey: ["cart", uid] });
      } catch (error) {
        logger.error("Error syncing guest cart", error);
        toast.error("Failed to sync cart");
      }
    },
    [queryClient],
  );

  // Sync guest cart + init when auth state changes
  useEffect(() => {
    if (authLoading) return;
    if (!userId) return;
    if (getGuestCart().length === 0) return;

    syncGuestCartToDatabase(userId);
  }, [userId, authLoading, syncGuestCartToDatabase]);

  const invalidateCart = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: cartQueryKey });
  }, [queryClient, cartQueryKey]);

  const addToCart = useCallback(
    async (
      productId: string,
      variantId: string | null = null,
      quantity: number = 1,
    ): Promise<boolean> => {
      return serializedCartOp(async () => {
        const validation = validateInput(cartItemSchema, {
          productId,
          variantId,
          quantity,
        });
        if (!validation.success) {
          toast.error(validation.errors?.[0] || "Invalid input");
          return false;
        }

        const { data: product, error: productError } = await supabase
          .from("products")
          .select("id, name, stock, price, image_url")
          .eq("id", productId)
          .maybeSingle();

        if (productError || !product) {
          toast.error("Product not found");
          return false;
        }

        let availableStock = product.stock;

        if (variantId) {
          const { data: variant, error: variantError } = await supabase
            .from("product_variants")
            .select("id, stock")
            .eq("id", variantId)
            .maybeSingle();

          if (variantError || !variant) {
            toast.error("Variant not found");
            return false;
          }
          availableStock = variant.stock;
        }

        if (!userId) {
          const guestCart = getGuestCart();
          const existingIndex = guestCart.findIndex(
            (item) =>
              item.product_id === productId && item.variant_id === variantId,
          );

          const currentQuantity =
            existingIndex >= 0 ? guestCart[existingIndex].quantity : 0;
          const newQuantity = currentQuantity + quantity;

          if (newQuantity > availableStock) {
            toast.error(`Only ${availableStock} items available`);
            return false;
          }

          if (existingIndex >= 0) {
            guestCart[existingIndex].quantity = newQuantity;
          } else {
            guestCart.push({
              product_id: productId,
              variant_id: variantId,
              quantity,
            });
          }

          saveGuestCart(guestCart);
          invalidateCart();
          toast.success("Added to cart!");
          return true;
        }

        const query = supabase
          .from("cart_items")
          .select("id, quantity")
          .eq("user_id", userId)
          .eq("product_id", productId);

        if (variantId) {
          query.eq("variant_id", variantId);
        } else {
          query.is("variant_id", null);
        }

        const { data: existing } = await query.maybeSingle();
        const newQuantity = (existing?.quantity || 0) + quantity;

        if (newQuantity > availableStock) {
          toast.error(`Only ${availableStock} items available`);
          return false;
        }

        if (existing) {
          const { error } = await supabase
            .from("cart_items")
            .update({
              quantity: newQuantity,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id);

          if (error) throw error;
        } else {
          const { error } = await supabase.from("cart_items").insert({
            user_id: userId,
            product_id: productId,
            variant_id: variantId,
            quantity,
          });

          if (error) throw error;
        }

        invalidateCart();
        toast.success("Added to cart!");
        return true;
      }).catch((error) => {
        logger.error("Error adding to cart", error);
        toast.error("Failed to add item to cart");
        return false;
      });
    },
    [userId, serializedCartOp, invalidateCart],
  );

  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      if (quantity < 1 || quantity > 99) {
        toast.error("Invalid quantity");
        return;
      }

      return serializedCartOp(async () => {
        if (!userId && cartItemId.startsWith("guest_")) {
          const guestCart = getGuestCart();
          const index = parseInt(cartItemId.replace("guest_", ""), 10);

          if (index >= 0 && index < guestCart.length) {
            const item = guestCart[index];

            const { data: stockData } = item.variant_id
              ? await supabase
                  .from("product_variants")
                  .select("stock")
                  .eq("id", item.variant_id)
                  .maybeSingle()
              : await supabase
                  .from("products")
                  .select("stock")
                  .eq("id", item.product_id)
                  .maybeSingle();

            const stock = stockData?.stock || 0;
            if (quantity > stock) {
              toast.error(`Only ${stock} items available`);
              return;
            }

            guestCart[index].quantity = quantity;
            saveGuestCart(guestCart);
            invalidateCart();
            toast.success("Quantity updated");
          }
          return;
        }

        const { data: cartItem, error: fetchError } = await supabase
          .from("cart_items")
          .select(
            `
          product_id,
          variant_id,
          product:products!cart_items_product_id_fkey (stock),
          variant:product_variants!cart_items_variant_id_fkey (stock)
        `,
          )
          .eq("id", cartItemId)
          .maybeSingle();

        if (fetchError || !cartItem) {
          toast.error("Cart item not found");
          return;
        }

        const stock = cartItem.variant?.stock ?? cartItem.product?.stock ?? 0;
        if (quantity > stock) {
          toast.error(`Only ${stock} items available`);
          return;
        }

        const { error } = await supabase
          .from("cart_items")
          .update({ quantity, updated_at: new Date().toISOString() })
          .eq("id", cartItemId);

        if (error) throw error;

        invalidateCart();
        toast.success("Quantity updated");
      }).catch((error) => {
        logger.error("Error updating quantity", error);
        toast.error("Failed to update quantity");
      });
    },
    [userId, serializedCartOp, invalidateCart],
  );

  const removeFromCart = useCallback(
    async (cartItemId: string) => {
      return serializedCartOp(async () => {
        if (!userId && cartItemId.startsWith("guest_")) {
          const guestCart = getGuestCart();
          const index = parseInt(cartItemId.replace("guest_", ""), 10);

          if (index >= 0 && index < guestCart.length) {
            guestCart.splice(index, 1);
            saveGuestCart(guestCart);
            invalidateCart();
            toast.success("Item removed");
          }
          return;
        }

        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("id", cartItemId);

        if (error) throw error;

        invalidateCart();
        toast.success("Item removed");
      }).catch((error) => {
        logger.error("Error removing from cart", error);
        toast.error("Failed to remove item");
      });
    },
    [userId, serializedCartOp, invalidateCart],
  );

  const clearCart = useCallback(async () => {
    return serializedCartOp(async () => {
      if (!userId) {
        clearGuestCart();
        invalidateCart();
        toast.success("Cart cleared");
        return;
      }

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;

      invalidateCart();
      toast.success("Cart cleared");
    }).catch((error) => {
      logger.error("Error clearing cart", error);
      toast.error("Failed to clear cart");
    });
  }, [userId, serializedCartOp, invalidateCart]);

  const cartItems = useMemo(() => cartQuery.data ?? [], [cartQuery.data]);

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems],
  );

  const cartTotal = useMemo(
    () =>
      cartItems.reduce((sum, item) => {
        const price = item.product?.price || 0;
        const adjustment = item.variant?.price_adjustment || 0;
        return sum + (price + adjustment) * item.quantity;
      }, 0),
    [cartItems],
  );

  return {
    cartItems,
    loading: cartQuery.isLoading,
    cartCount,
    cartTotal,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refetch: () => cartQuery.refetch(),
  };
};
