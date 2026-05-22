import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { localStorage, STORAGE_KEYS } from "@/lib/storage";
import { useAuth } from "@/contexts/AuthContext";
import { logger } from "@/lib/logger";
import { cartItemSchema, validateInput } from "@/lib/validation/schemas";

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
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated, isLoading } = useAuth();
  const userId = isAuthenticated && user ? user.id : null;
  const lastCartOp = useRef<Promise<void>>(Promise.resolve());

  const serializedCartOp = useCallback(async <T>(fn: () => Promise<T>): Promise<T> => {
    const prev = lastCartOp.current;
    let resolve: (value: T) => void;
    let reject: (reason: unknown) => void;
    const result = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
    lastCartOp.current = prev
      .then(() => fn().then(resolve!, reject!), () => fn().then(resolve!, reject!))
      .then(() => {}, () => {});
    return result;
  }, []);

  const fetchCartItems = useCallback(async (uid: string) => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("cart_items")
        .select(`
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
        `)
        .eq("user_id", uid);

      if (error) {
        logger.error("Error fetching cart", error);
        toast.error("Failed to load cart items");
        return;
      }

      setCartItems(data || []);
    } catch (error) {
      logger.error("Error fetching cart", error);
      toast.error("Failed to load cart items");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadGuestCart = useCallback(async () => {
    try {
      setLoading(true);
      const guestItems = getGuestCart();

      if (guestItems.length === 0) {
        setCartItems([]);
        return;
      }

      // Batch fetch products and variants
      const productIds = [...new Set(guestItems.map(item => item.product_id))];
      const variantIds = guestItems
        .map(item => item.variant_id)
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
          : Promise.resolve({ data: [] })
      ]);

      const products = productsResult.data || [];
      const variants = variantsResult.data || [];

      const enrichedItems: CartItem[] = guestItems.map((item, index) => ({
        id: `guest_${index}`,
        product_id: item.product_id,
        variant_id: item.variant_id,
        quantity: item.quantity,
        product: products.find(p => p.id === item.product_id),
        variant: variants.find(v => v.id === item.variant_id),
      }));

      setCartItems(enrichedItems);
    } catch (error) {
      logger.error("Error loading guest cart", error);
      // Fallback: keep any guest items as basic entries so the cart isn't lost
      // on a Supabase connectivity failure
      const rawItems = getGuestCart();
      if (rawItems.length > 0) {
        const basicItems: CartItem[] = rawItems.map((item, index) => ({
          id: `guest_${index}`,
          product_id: item.product_id,
          variant_id: item.variant_id,
          quantity: item.quantity,
        }));
        setCartItems(basicItems);
      } else {
        setCartItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const syncGuestCartToDatabase = useCallback(async (uid: string) => {
    const guestItems = getGuestCart();
    if (guestItems.length === 0) return;

    try {
      // Security: MED-005 fix — Fetch valid stock to validate guest items before inserting
      // Prevents users from syncing out-of-stock or discontinued items
      const productIds = guestItems.filter(i => !i.variant_id).map(i => i.product_id);
      const variantIds = guestItems.filter(i => i.variant_id).map(i => i.variant_id).filter((id): id is string => id != null);

      const productsMap = new Map();
      const variantsMap = new Map();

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
        data?.forEach(v => variantsMap.set(v.id, v));
      }

      // 1. Fetch all existing cart items for this user once
      const { data: existingItems, error: fetchError } = await supabase
        .from("cart_items")
        .select("id, product_id, variant_id, quantity")
        .eq("user_id", uid);

      if (fetchError) throw fetchError;

      // Create a lookup map for O(1) access
      type ExistingCartItem = { id: string; quantity: number; product_id: string; variant_id: string | null };
      type CartUpdate = {
        id: string;
        quantity: number;
        updated_at: string;
      };
      type CartInsert = {
        user_id: string;
        product_id: string;
        variant_id: string | null;
        quantity: number;
      };
      const existingMap = new Map<string, ExistingCartItem>();
      existingItems?.forEach(item => {
        const key = `${item.product_id}:${item.variant_id || ""}`;
        existingMap.set(key, item as ExistingCartItem);
      });

      const updates: CartUpdate[] = [];
      const inserts: CartInsert[] = [];
      let hadInvalidItems = false;

      for (const guestItem of guestItems) {
        // Security MED-005: Validate stock and availability
        const isVariant = !!guestItem.variant_id;
        const availableStock = isVariant
          ? variantsMap.get(guestItem.variant_id)?.stock
          : productsMap.get(guestItem.product_id)?.stock;

        // Note: productsMap status isn't uniformly strictly typed across projects, relying on stock > 0
        if (availableStock === undefined || availableStock <= 0) {
          logger.warn("Discarding guest cart item due to lack of stock or availability", { guestItem });
          hadInvalidItems = true;
          continue; // Item discontinued or out of stock
        }

        const validQuantity = Math.min(guestItem.quantity, availableStock);
        const key = `${guestItem.product_id}:${guestItem.variant_id || ""}`;
        const existing = existingMap.get(key);

        if (existing) {
          // Cap new quantity at exactly available stock
          const newQty = Math.min(existing.quantity + validQuantity, availableStock);
          updates.push({
            id: existing.id,
            quantity: newQty,
            updated_at: new Date().toISOString()
          });
        } else {
          inserts.push({
            user_id: uid,
            product_id: guestItem.product_id,
            variant_id: guestItem.variant_id,
            quantity: validQuantity
          });
        }
      }

      // If no valid items remained, just clear the cart and return
      if (updates.length === 0 && inserts.length === 0) {
        clearGuestCart();
        if (hadInvalidItems) {
          toast.error("Items in your guest cart were no longer available.");
        }
        return;
      }

      // 2. Perform batched operations
      const promises = [];
      if (updates.length > 0) {
        // Supabase doesn't support bulk update with different values easily in one call 
        // without a custom RPC, but we can parallelize or use a single upsert if we 
        // provide the primary keys.
        // Cast: upsert by primary key — runtime only needs id+changed fields,
        // but generated insert type requires full row. Safe because rows already exist.
        promises.push(supabase.from("cart_items").upsert(updates as unknown as CartInsert[]));
      }
      if (inserts.length > 0) {
        promises.push(supabase.from("cart_items").insert(inserts));
      }

      if (promises.length > 0) {
        const results = await Promise.all(promises);
        const errors = results.filter(r => r.error).map(r => r.error);
        if (errors.length > 0) throw errors[0];
      }

      clearGuestCart();
      if (hadInvalidItems) {
        toast.info("Cart synced successfully, but some unavailable items were removed.");
      } else {
        toast.success("Cart synced successfully!");
      }
    } catch (error) {
      logger.error("Error syncing guest cart", error);
      toast.error("Failed to sync cart");
    }
  }, []);

  // Initialize cart on auth state change
  useEffect(() => {
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const initializeCart = async () => {
      if (isLoading) return;

      if (userId) {
        // Sync guest cart if exists
        if (getGuestCart().length > 0) {
          await syncGuestCartToDatabase(userId);
        }

        await fetchCartItems(userId);

        // Realtime subscription — use unique channel name to avoid "already subscribed" errors
        // when the effect re-runs before the previous channel is fully cleaned up
        const channelName = `cart-changes-${userId}-${Date.now()}`;
        channel = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'cart_items',
              filter: `user_id=eq.${userId}`
            },
            () => fetchCartItems(userId)
          )
          .subscribe();
      } else {
        await loadGuestCart();
      }
    };

    initializeCart();

    return () => {
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [userId, isLoading, fetchCartItems, loadGuestCart, syncGuestCartToDatabase]);

  const addToCart = useCallback(async (
    productId: string,
    variantId: string | null = null,
    quantity: number = 1
  ): Promise<boolean> => {
    return serializedCartOp(async () => {
      // Validate input
      const validation = validateInput(cartItemSchema, { productId, variantId, quantity });
      if (!validation.success) {
        toast.error(validation.errors?.[0] || "Invalid input");
        return false;
      }

      // Verify product exists and check stock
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

      // Guest user flow
      if (!userId) {
        const guestCart = getGuestCart();
        const existingIndex = guestCart.findIndex(
          item => item.product_id === productId && item.variant_id === variantId
        );

        const currentQuantity = existingIndex >= 0 ? guestCart[existingIndex].quantity : 0;
        const newQuantity = currentQuantity + quantity;

        if (newQuantity > availableStock) {
          toast.error(`Only ${availableStock} items available`);
          return false;
        }

        if (existingIndex >= 0) {
          guestCart[existingIndex].quantity = newQuantity;
        } else {
          guestCart.push({ product_id: productId, variant_id: variantId, quantity });
        }

        saveGuestCart(guestCart);
        await loadGuestCart();
        toast.success("Added to cart!");
        return true;
      }

      // Authenticated user flow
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
          .update({ quantity: newQuantity, updated_at: new Date().toISOString() })
          .eq("id", existing.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("cart_items")
          .insert({
            user_id: userId,
            product_id: productId,
            variant_id: variantId,
            quantity,
          });

        if (error) throw error;
      }

      await fetchCartItems(userId);
      toast.success("Added to cart!");
      return true;
    }).catch((error) => {
      logger.error("Error adding to cart", error);
      toast.error("Failed to add item to cart");
      return false;
    });
  }, [userId, fetchCartItems, loadGuestCart, serializedCartOp]);

  const updateQuantity = useCallback(async (cartItemId: string, quantity: number) => {
    if (quantity < 1 || quantity > 99) {
      toast.error("Invalid quantity");
      return;
    }

    return serializedCartOp(async () => {
      // Guest user
      if (!userId && cartItemId.startsWith("guest_")) {
        const guestCart = getGuestCart();
        const index = parseInt(cartItemId.replace("guest_", ""), 10);

        if (index >= 0 && index < guestCart.length) {
          const item = guestCart[index];

          // Check stock
          const { data: stockData } = item.variant_id
            ? await supabase.from("product_variants").select("stock").eq("id", item.variant_id).maybeSingle()
            : await supabase.from("products").select("stock").eq("id", item.product_id).maybeSingle();

          const stock = stockData?.stock || 0;
          if (quantity > stock) {
            toast.error(`Only ${stock} items available`);
            return;
          }

          guestCart[index].quantity = quantity;
          saveGuestCart(guestCart);
          await loadGuestCart();
          toast.success("Quantity updated");
        }
        return;
      }

      // Authenticated user
      const { data: cartItem, error: fetchError } = await supabase
        .from("cart_items")
        .select(`
          product_id,
          variant_id,
          product:products!cart_items_product_id_fkey (stock),
          variant:product_variants!cart_items_variant_id_fkey (stock)
        `)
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

      if (userId) await fetchCartItems(userId);
      toast.success("Quantity updated");
    }).catch((error) => {
      logger.error("Error updating quantity", error);
      toast.error("Failed to update quantity");
    });
  }, [userId, fetchCartItems, loadGuestCart, serializedCartOp]);

  const removeFromCart = useCallback(async (cartItemId: string) => {
    return serializedCartOp(async () => {
      if (!userId && cartItemId.startsWith("guest_")) {
        const guestCart = getGuestCart();
        const index = parseInt(cartItemId.replace("guest_", ""), 10);

        if (index >= 0 && index < guestCart.length) {
          guestCart.splice(index, 1);
          saveGuestCart(guestCart);
          await loadGuestCart();
          toast.success("Item removed");
        }
        return;
      }

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("id", cartItemId);

      if (error) throw error;

      if (userId) await fetchCartItems(userId);
      toast.success("Item removed");
    }).catch((error) => {
      logger.error("Error removing from cart", error);
      toast.error("Failed to remove item");
    });
  }, [userId, fetchCartItems, loadGuestCart, serializedCartOp]);

  const clearCart = useCallback(async () => {
    return serializedCartOp(async () => {
      if (!userId) {
        clearGuestCart();
        setCartItems([]);
        toast.success("Cart cleared");
        return;
      }

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;

      setCartItems([]);
      toast.success("Cart cleared");
    }).catch((error) => {
      logger.error("Error clearing cart", error);
      toast.error("Failed to clear cart");
    });
  }, [userId, serializedCartOp]);

  // Memoized computed values for better performance
  const cartCount = useMemo(() =>
    cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartTotal = useMemo(() =>
    cartItems.reduce((sum, item) => {
      const price = item.product?.price || 0;
      const adjustment = item.variant?.price_adjustment || 0;
      return sum + (price + adjustment) * item.quantity;
    }, 0),
    [cartItems]
  );

  return {
    cartItems,
    loading,
    cartCount,
    cartTotal,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refetch: userId ? () => fetchCartItems(userId) : loadGuestCart,
  };
};
