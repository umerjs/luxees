import React, {
  createContext,
  useContext,
  useCallback,
  useState,
  useEffect,
  ReactNode,
  useRef,
} from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { logger } from "@/lib/logger";
import { toast } from "sonner";

/**
 * CartItem with all related data
 */
export interface CartItem {
  id: string;
  user_id?: string;
  product_id: string;
  variant_id?: string | null;
  quantity: number;
  product?: {
    id: string;
    name: string;
    price: number;
    image_url?: string | null;
    stock: number;
    category?: string;
  };
  variant?: {
    id: string;
    size?: string;
    price_adjustment?: number;
    stock: number;
  };
  created_at?: string;
  updated_at?: string;
}

/**
 * Optimistic update state for tracking pending operations
 */
interface PendingOperation {
  id: string;
  type: "add" | "update" | "remove";
  timestamp: number;
  productId: string;
  variantId?: string | null;
  quantity?: number;
}

/**
 * Cart context type
 */
interface CartContextType {
  cartItems: CartItem[];
  loading: boolean;
  isInitialized: boolean;
  cartCount: number;
  cartTotal: number;
  pendingOperations: Map<string, PendingOperation>;

  // Actions
  addToCart: (
    productId: string,
    variantId?: string | null,
    quantity?: number,
  ) => Promise<boolean>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<void>;
  removeFromCart: (cartItemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  refetch: () => Promise<void>;

  // Helpers
  getItemById: (id: string) => CartItem | undefined;
  hasItem: (productId: string, variantId?: string | null) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const GUEST_CART_KEY = "luxees_guest_cart";
const OPERATION_TIMEOUT = 30000; // 30 seconds timeout for operations

/**
 * Guest cart storage helpers
 */
function getGuestCart(): CartItem[] {
  try {
    const stored = localStorage.getItem(GUEST_CART_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (err) {
    logger.warn("Failed to load guest cart", err);
    return [];
  }
}

function saveGuestCart(items: CartItem[]): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch (err) {
    logger.warn("Failed to save guest cart", err);
  }
}

function clearGuestCart(): void {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch (err) {
    logger.warn("Failed to clear guest cart", err);
  }
}

/**
 * CartProvider component - Wraps the application with cart state management
 */
export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const pendingOperationsRef = useRef<Map<string, PendingOperation>>(new Map());
  const realtimeChannelRef = useRef<RealtimeChannel | null>(null);
  const isMountedRef = useRef(true);
  const operationTimeoutsRef = useRef<Map<string, NodeJS.Timeout>>(new Map());

  /**
   * Initialize cart on mount and listen for auth changes
   */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    isMountedRef.current = true;

    const initializeCart = async () => {
      try {
        // Get current session
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const currentUserId = session?.user?.id || null;
        setUserId(currentUserId);

        if (currentUserId) {
          // Authenticated user - fetch from DB
          await fetchCartItems(currentUserId);
          setupRealtimeSubscription(currentUserId);
        } else {
          // Guest user - load from localStorage
          await loadGuestCart();
        }

        if (isMountedRef.current) {
          setIsInitialized(true);
        }
      } catch (err) {
        logger.error("Failed to initialize cart", err);
        if (isMountedRef.current) {
          setIsInitialized(true);
        }
      } finally {
        if (isMountedRef.current) {
          setLoading(false);
        }
      }
    };

    initializeCart();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMountedRef.current) return;

      const newUserId = session?.user?.id || null;

      // If user logged in, migrate guest cart to their account
      if (
        event === "SIGNED_IN" &&
        newUserId &&
        userId === null &&
        cartItems.length > 0
      ) {
        logger.info("User signed in with existing guest cart, migrating items");
        // Migrate guest cart items to user's cart
        for (const item of cartItems) {
          await addToCart(item.product_id, item.variant_id, item.quantity);
        }
        clearGuestCart();
      } else if (event === "SIGNED_OUT") {
        // User logged out - reset to guest cart
        clearRealtimeSubscription();
        setCartItems([]);
        setUserId(null);
      } else if (event === "SIGNED_IN" && newUserId && newUserId !== userId) {
        // User switched accounts
        setUserId(newUserId);
        await fetchCartItems(newUserId);
        setupRealtimeSubscription(newUserId);
      }
    });

    return () => {
      isMountedRef.current = false;
      subscription?.unsubscribe();
      clearRealtimeSubscription();
      // Clear all pending timeouts
      const timeouts = operationTimeoutsRef.current;
      timeouts.forEach((timeout) => clearTimeout(timeout));
      timeouts.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Fetch cart items from Supabase for authenticated user
   */
  const fetchCartItems = useCallback(async (currentUserId: string) => {
    try {
      const { data, error } = await supabase
        .from("cart_items")
        .select(
          `
          id,
          user_id,
          product_id,
          variant_id,
          quantity,
          created_at,
          updated_at,
          product:products!cart_items_product_id_fkey (
            id,
            name,
            price,
            image_url,
            stock,
            category
          ),
          variant:product_variants!cart_items_variant_id_fkey (
            id,
            size,
            price_adjustment,
            stock
          )
        `,
        )
        .eq("user_id", currentUserId);

      if (error) {
        logger.error("Failed to fetch cart items", error);
        return;
      }

      if (isMountedRef.current) {
        const transformedData = (data || []).map((item) => ({
          ...item,
          product: item.product
            ? {
                ...item.product,
                image_url: item.product.image_url ?? undefined,
              }
            : undefined,
        }));
        setCartItems(transformedData);
      }
    } catch (err) {
      logger.error("Exception while fetching cart items", err);
    }
  }, []);

  /**
   * Load guest cart from localStorage
   */
  const loadGuestCart = useCallback(async () => {
    try {
      const items = getGuestCart();

      if (items.length === 0) {
        if (isMountedRef.current) {
          setCartItems([]);
        }
        return;
      }

      // Fetch product details for guest items
      const productIds = items.map((item) => item.product_id);
      const { data: products, error: productError } = await supabase
        .from("products")
        .select("id, name, price, image_url, stock, category")
        .in("id", productIds);

      if (productError || !products) {
        logger.error(
          "Failed to fetch product details for guest cart",
          productError,
        );
        return;
      }

      // Enrich guest items with product data
      const enrichedItems = items.map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        return {
          ...item,
          product: product
            ? {
                ...product,
                image_url: product.image_url ?? undefined,
              }
            : undefined,
        };
      });

      if (isMountedRef.current) {
        setCartItems(enrichedItems);
      }
    } catch (err) {
      logger.error("Failed to load guest cart", err);
    }
  }, []);

  /**
   * Clear realtime subscription
   */
  const clearRealtimeSubscription = useCallback(() => {
    if (realtimeChannelRef.current) {
      realtimeChannelRef.current.unsubscribe();
      realtimeChannelRef.current = null;
    }
  }, []);

  /**
   * Setup real-time subscription for authenticated users
   */
  const setupRealtimeSubscription = useCallback(
    (currentUserId: string) => {
      // Clear existing subscription if any
      clearRealtimeSubscription();

      // Subscribe to changes on this user's cart items
      const channel = supabase
        .channel(`cart_items_${currentUserId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "cart_items",
            filter: `user_id=eq.${currentUserId}`,
          },
          async (payload) => {
            if (!isMountedRef.current) return;

            logger.info("Cart item changed via realtime", payload.eventType);

            // Refetch cart to ensure consistency
            await fetchCartItems(currentUserId);
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            logger.info("Subscribed to cart items realtime updates");
          } else if (status === "CLOSED") {
            logger.warn("Unsubscribed from cart items realtime updates");
          }
        });

      realtimeChannelRef.current = channel;
    },
    [clearRealtimeSubscription, fetchCartItems],
  );

  /**
   * Optimistic add to cart with instant UI update
   */
  const addToCart = useCallback(
    async (
      productId: string,
      variantId?: string | null,
      quantity: number = 1,
    ): Promise<boolean> => {
      // Validate input
      if (!productId || quantity < 1 || quantity > 999) {
        toast.error("Invalid product or quantity");
        return false;
      }

      try {
        // 1. Fetch product and stock info
        const { data: product, error: productError } = await supabase
          .from("products")
          .select("id, name, price, image_url, stock, category")
          .eq("id", productId)
          .maybeSingle();

        if (productError || !product) {
          toast.error("Product not found");
          return false;
        }

        let availableStock = product.stock;
        let variant: any = null;

        if (variantId) {
          const { data: variantData, error: variantError } = await supabase
            .from("product_variants")
            .select("id, size, price_adjustment, stock")
            .eq("id", variantId)
            .maybeSingle();

          if (variantError || !variantData) {
            toast.error("Variant not found");
            return false;
          }

          variant = variantData;
          availableStock = variantData.stock;
        }

        // 2. Check stock
        if (quantity > availableStock) {
          toast.error(`Only ${availableStock} items available`);
          return false;
        }

        // 3. Prepare optimistic update
        const operationId = `add_${productId}_${variantId || "null"}_${Date.now()}`;
        const temporaryId = `temp_${operationId}`;

        const optimisticItem: CartItem = {
          id: temporaryId,
          product_id: productId,
          variant_id: variantId || null,
          quantity,
          product: {
            ...product,
            image_url: product.image_url ?? undefined,
          },
          variant: variant || undefined,
        };

        // 4. Perform optimistic update
        setCartItems((prev) => {
          // Check if item already exists
          const existingIndex = prev.findIndex(
            (item) =>
              item.product_id === productId && item.variant_id === variantId,
          );

          if (existingIndex >= 0) {
            // Update existing item
            const newQuantity = prev[existingIndex].quantity + quantity;
            if (newQuantity > availableStock) {
              toast.error(`Only ${availableStock} items available`);
              return prev; // Don't update
            }
            const updated = [...prev];
            updated[existingIndex] = {
              ...updated[existingIndex],
              quantity: newQuantity,
            };
            return updated;
          }

          // Add new item
          return [...prev, optimisticItem];
        });

        // 5. Update pending operations
        pendingOperationsRef.current.set(operationId, {
          id: operationId,
          type: "add",
          timestamp: Date.now(),
          productId,
          variantId: variantId || undefined,
          quantity,
        });

        // 6. Set timeout for operation
        const timeout = setTimeout(() => {
          pendingOperationsRef.current.delete(operationId);
        }, OPERATION_TIMEOUT);
        operationTimeoutsRef.current.set(operationId, timeout);

        // 7. Perform async database update
        if (!userId) {
          // Guest user - save to localStorage
          const guestCart = getGuestCart();
          const existingIndex = guestCart.findIndex(
            (item) =>
              item.product_id === productId && item.variant_id === variantId,
          );

          if (existingIndex >= 0) {
            guestCart[existingIndex].quantity += quantity;
          } else {
            guestCart.push({
              ...optimisticItem,
              id: optimisticItem.id, // Keep temp ID for guest
            });
          }

          saveGuestCart(guestCart);
          toast.success("Added to cart!");
          return true;
        } else {
          // Authenticated user - update Supabase
          const { data: existing } = await supabase
            .from("cart_items")
            .select("id, quantity")
            .eq("user_id", userId)
            .eq("product_id", productId)
            .is("variant_id", variantId || null)
            .maybeSingle();

          const newQuantity = (existing?.quantity || 0) + quantity;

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
              variant_id: variantId || null,
              quantity,
            });

            if (error) throw error;
          }

          // Refetch to get actual DB data
          await fetchCartItems(userId);
          toast.success("Added to cart!");
          return true;
        }
      } catch (err) {
        logger.error("Error adding to cart", err);

        // Rollback optimistic update on error
        const existingIndex = cartItems.findIndex(
          (item) =>
            item.product_id === productId && item.variant_id === variantId,
        );
        if (existingIndex >= 0) {
          setCartItems((prev) => {
            const updated = [...prev];
            if (updated[existingIndex].quantity <= 1) {
              updated.splice(existingIndex, 1);
            } else {
              updated[existingIndex] = {
                ...updated[existingIndex],
                quantity: updated[existingIndex].quantity - 1,
              };
            }
            return updated;
          });
        }

        toast.error("Failed to add item to cart");
        return false;
      } finally {
        // Clean up pending operation
        const operationId = `add_${productId}_${variantId || "null"}`;
        pendingOperationsRef.current.delete(operationId);
        const timeout = operationTimeoutsRef.current.get(operationId);
        if (timeout) {
          clearTimeout(timeout);
          operationTimeoutsRef.current.delete(operationId);
        }
      }
    },
    [userId, fetchCartItems, cartItems],
  );

  /**
   * Update quantity with optimistic update
   */
  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      if (quantity < 1 || quantity > 999) {
        toast.error("Invalid quantity");
        return;
      }

      try {
        // Store original state for rollback
        const originalItem = cartItems.find((item) => item.id === cartItemId);
        if (!originalItem) {
          toast.error("Item not found");
          return;
        }

        const originalQuantity = originalItem.quantity;

        // 1. Optimistic update
        setCartItems((prev) =>
          prev.map((item) =>
            item.id === cartItemId ? { ...item, quantity } : item,
          ),
        );

        // 2. Guest user
        if (!userId && cartItemId.startsWith("guest_")) {
          const guestCart = getGuestCart();
          const index = parseInt(cartItemId.replace("guest_", ""), 10);

          if (index >= 0 && index < guestCart.length) {
            guestCart[index].quantity = quantity;
            saveGuestCart(guestCart);
            toast.success("Quantity updated");
          }
          return;
        }

        // 3. Authenticated user
        const { error } = await supabase
          .from("cart_items")
          .update({
            quantity,
            updated_at: new Date().toISOString(),
          })
          .eq("id", cartItemId);

        if (error) throw error;

        if (userId) {
          await fetchCartItems(userId);
        }

        toast.success("Quantity updated");
      } catch (err) {
        logger.error("Error updating quantity", err);

        // Rollback optimistic update
        const originalItem = cartItems.find((item) => item.id === cartItemId);
        if (originalItem) {
          setCartItems((prev) =>
            prev.map((item) =>
              item.id === cartItemId
                ? { ...item, quantity: originalItem.quantity }
                : item,
            ),
          );
        }

        toast.error("Failed to update quantity");
      }
    },
    [userId, fetchCartItems, cartItems],
  );

  /**
   * Remove from cart with optimistic update
   */
  const removeFromCart = useCallback(
    async (cartItemId: string) => {
      try {
        // Store original state for rollback
        const originalItem = cartItems.find((item) => item.id === cartItemId);
        if (!originalItem) {
          toast.error("Item not found");
          return;
        }

        // 1. Optimistic remove
        setCartItems((prev) => prev.filter((item) => item.id !== cartItemId));

        // 2. Guest user
        if (!userId && cartItemId.startsWith("guest_")) {
          const guestCart = getGuestCart();
          const index = parseInt(cartItemId.replace("guest_", ""), 10);

          if (index >= 0 && index < guestCart.length) {
            guestCart.splice(index, 1);
            saveGuestCart(guestCart);
            toast.success("Item removed");
          }
          return;
        }

        // 3. Authenticated user
        const { error } = await supabase
          .from("cart_items")
          .delete()
          .eq("id", cartItemId);

        if (error) throw error;

        if (userId) {
          await fetchCartItems(userId);
        }

        toast.success("Item removed");
      } catch (err) {
        logger.error("Error removing from cart", err);

        // Rollback optimistic update
        if (cartItems.find((item) => item.id === cartItemId) === undefined) {
          const originalItem = cartItems.find((item) => item.id === cartItemId);
          if (originalItem) {
            setCartItems((prev) => [...prev, originalItem]);
          }
        }

        toast.error("Failed to remove item");
      }
    },
    [userId, fetchCartItems, cartItems],
  );

  /**
   * Clear entire cart
   */
  const clearCart = useCallback(async () => {
    try {
      // Optimistic clear
      const originalItems = [...cartItems];
      setCartItems([]);

      if (!userId) {
        clearGuestCart();
        toast.success("Cart cleared");
        return;
      }

      // Authenticated user
      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;

      toast.success("Cart cleared");
    } catch (err) {
      logger.error("Error clearing cart", err);
      toast.error("Failed to clear cart");
    }
  }, [userId, cartItems]);

  /**
   * Manual refetch
   */
  const refetch = useCallback(async () => {
    if (userId) {
      await fetchCartItems(userId);
    } else {
      await loadGuestCart();
    }
  }, [userId, fetchCartItems, loadGuestCart]);

  /**
   * Computed values
   */
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    const adjustment = item.variant?.price_adjustment || 0;
    return sum + (price + adjustment) * item.quantity;
  }, 0);

  /**
   * Helper functions
   */
  const getItemById = useCallback(
    (id: string) => cartItems.find((item) => item.id === id),
    [cartItems],
  );

  const hasItem = useCallback(
    (productId: string, variantId?: string | null) =>
      cartItems.some(
        (item) =>
          item.product_id === productId && item.variant_id === variantId,
      ),
    [cartItems],
  );

  const value: CartContextType = {
    cartItems,
    loading,
    isInitialized,
    cartCount,
    cartTotal,
    pendingOperations: pendingOperationsRef.current,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    refetch,
    getItemById,
    hasItem,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/**
 * Hook to use cart context
 */
export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within CartProvider");
  }
  return context;
}
