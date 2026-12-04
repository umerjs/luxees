"use client";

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
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/AuthContext";
import { getEffectiveUnitPrice } from "@/entities/product/lib/price";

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
    sale_price?: number | null;
    sale_ends_at?: string | null;
    stripe_enabled?: boolean | null;
  };
  variant?: {
    id: string;
    size?: string;
    color?: string;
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
  // FIX 7: pendingOperations is now a plain object derived from state so consumers
  // receive a new reference on every update and re-renders fire correctly.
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
  const { user: authUser, isLoading: authLoading } = useAuth();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  // FIX 7: use state for pendingOperations so consumers re-render when it changes.
  const [pendingOperations, setPendingOperations] = useState<
    Map<string, PendingOperation>
  >(new Map());

  // FIX 4: keep up-to-date refs for values used inside the auth listener closure.
  const userIdRef = useRef<string | null>(null);
  const cartItemsRef = useRef<CartItem[]>([]);

  const realtimeChannelRef = useRef<RealtimeChannel | null>(null);
  const isMountedRef = useRef(true);
  const operationTimeoutsRef = useRef<
    Map<string, ReturnType<typeof setTimeout>>
  >(new Map());

  // Keep refs in sync with the latest state values.
  useEffect(() => {
    userIdRef.current = userId;
  }, [userId]);

  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);

  // ---------------------------------------------------------------------------
  // Pending-operations helpers (work with state, not a plain ref)
  // ---------------------------------------------------------------------------
  const addPendingOperation = useCallback((op: PendingOperation) => {
    setPendingOperations((prev: Map<string, PendingOperation>) =>
      new Map(prev).set(op.id, op),
    );
  }, []);

  const removePendingOperation = useCallback((operationId: string) => {
    setPendingOperations((prev: Map<string, PendingOperation>) => {
      const next = new Map(prev);
      next.delete(operationId);
      return next;
    });
  }, []);

  // Add a queue for concurrent addToCart calls
  const addToCartQueue = useRef<Promise<boolean>>(Promise.resolve(true));
  const queueAddToCart = useCallback(
    (fn: () => Promise<boolean>): Promise<boolean> => {
      addToCartQueue.current = addToCartQueue.current.finally(() => fn());
      return addToCartQueue.current;
    },
    [],
  );

  // ---------------------------------------------------------------------------
  // Fetch / load helpers
  // ---------------------------------------------------------------------------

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
            sale_price,
            sale_ends_at,
            stripe_enabled,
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
        const transformedData = (data || []).map(
          (item: Record<string, any>) => ({
            ...item,
            product: item.product
              ? {
                  ...item.product,
                  image_url: item.product.image_url ?? "",
                }
              : undefined,
            variant: item.variant
              ? {
                  ...item.variant,
                  size: item.variant.size ?? undefined,
                  price_adjustment: item.variant.price_adjustment ?? undefined,
                }
              : undefined,
          }),
        );
        setCartItems(transformedData as CartItem[]);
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
        .select(
          "id, name, price, sale_price, sale_ends_at, stripe_enabled, image_url, stock, category",
        )
        .in("id", productIds);

      if (productError || !products) {
        logger.error(
          "Failed to fetch product details for guest cart",
          productError,
        );
        return;
      }

      // Enrich guest items with product data and stable UUIDs
      const enrichedItems = items.map((item) => {
        const product = products.find((p) => p.id === item.product_id);
        return {
          ...item,
          id:
            item.id && /^[0-9a-f-]{36}$/.test(item.id)
              ? item.id
              : crypto.randomUUID(),
          product: product
            ? {
                ...product,
                image_url: product.image_url ?? "",
              }
            : undefined,
        };
      });

      // Re-save to migrate old temp IDs to UUIDs
      saveGuestCart(enrichedItems);

      if (isMountedRef.current) {
        setCartItems(enrichedItems);
      }
    } catch (err) {
      logger.error("Failed to load guest cart", err);
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Realtime subscription
  // ---------------------------------------------------------------------------

  const clearRealtimeSubscription = useCallback(() => {
    if (realtimeChannelRef.current) {
      supabase.removeChannel(realtimeChannelRef.current);
      realtimeChannelRef.current = null;
    }
  }, []);

  const setupRealtimeSubscription = useCallback(
    (currentUserId: string) => {
      clearRealtimeSubscription();

      const channel = supabase
        .channel(`cart_items_${currentUserId}_${crypto.randomUUID()}`)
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
            await fetchCartItems(currentUserId);
          },
        )
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            logger.info(`Cart realtime subscribed: ${currentUserId}`);
          } else if (status === "CLOSED" || status === "CHANNEL_ERROR") {
            logger.warn(`Cart realtime status: ${status}`);
          }
        });

      realtimeChannelRef.current = channel;
    },
    [clearRealtimeSubscription, fetchCartItems],
  );

  // ---------------------------------------------------------------------------
  // Initialise cart — reactive to auth state from centralized AuthContext
  // ---------------------------------------------------------------------------

  // FIX 4: addToCart is referenced inside the auth listener. Declare a stable ref
  // so the listener always calls the latest version without needing it in deps.
  const addToCartRef = useRef<CartContextType["addToCart"]>(async () => false);

  // Track previous user ID to detect sign-in / sign-out transitions
  const prevAuthUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    isMountedRef.current = true;

    const currentUserId = authUser?.id ?? null;
    const prevUserId = prevAuthUserIdRef.current;

    // Skip if auth is still loading (undefined = not yet set)
    if (authLoading && prevUserId === undefined) {
      return;
    }

    // No change in user ID — skip
    if (prevUserId !== undefined && prevUserId === currentUserId) {
      return;
    }

    prevAuthUserIdRef.current = currentUserId;

    const initializeCart = async () => {
      try {
        setUserId(currentUserId);
        userIdRef.current = currentUserId;

        if (currentUserId) {
          // User just signed in — check if we need to migrate guest cart
          if (prevUserId === null && cartItemsRef.current.length > 0) {
            logger.info(
              "User signed in with existing guest cart, migrating items",
            );
            const guestItems = [...cartItemsRef.current];
            const results = await Promise.allSettled(
              guestItems.map((item) =>
                addToCartRef.current(
                  item.product_id,
                  item.variant_id,
                  item.quantity,
                ),
              ),
            );
            const failures = results.filter((r) => r.status === "rejected");
            if (failures.length === 0) {
              clearGuestCart();
            } else {
              logger.error(
                `${failures.length} guest cart item(s) failed to migrate`,
                failures,
              );
              toast.error(
                "Some items from your guest cart couldn't be added. Please check your cart.",
              );
            }
          }

          await fetchCartItems(currentUserId);
          setupRealtimeSubscription(currentUserId);
        } else {
          // User is signed out or guest — clear realtime and load guest cart
          clearRealtimeSubscription();
          if (prevUserId !== undefined) {
            // Transition from signed-in to signed-out
            setCartItems([]);
          }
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

    // Cleanup function — clears all pending timeouts and realtime subscription
    const cleanup = () => {
      isMountedRef.current = false;
      clearRealtimeSubscription();
      // Capture the ref value before cleanup to avoid stale reference
      const timeouts = operationTimeoutsRef.current;
      timeouts.forEach((timeout) => clearTimeout(timeout));
      timeouts.clear();
    };

    return cleanup;
  }, [
    authUser?.id,
    authLoading,
    clearRealtimeSubscription,
    fetchCartItems,
    loadGuestCart,
    setupRealtimeSubscription,
  ]);
  // ---------------------------------------------------------------------------
  // Cart actions
  // ---------------------------------------------------------------------------

  /**
   * FIX 1 + FIX 5: addToCart
   *   – operationId is declared BEFORE the try/finally so both blocks share the
   *     exact same string (no more missing-timestamp mismatch).
   *   – cartItems removed from the dependency array; rollback uses a pre-captured
   *     snapshot instead of the stale closure value.
   */
  const addToCart = useCallback(
    async (
      productId: string,
      variantId?: string | null,
      quantity: number = 1,
    ): Promise<boolean> => {
      return queueAddToCart(async () => {
        if (!productId || quantity < 1 || quantity > 999) {
          toast.error("Invalid product or quantity");
          return false;
        }

        // FIX 1: declare operationId here so try AND finally share the same value.
        const operationId = `add_${productId}_${variantId ?? "null"}_${Date.now()}`;
        const temporaryId = crypto.randomUUID();

        // Capture a snapshot of cart state for potential rollback.
        // FIX 5: use the ref so we don't need cartItems in the dep array.
        const snapshotBeforeAdd = [...cartItemsRef.current];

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

          const optimisticItem: CartItem = {
            id: temporaryId,
            product_id: productId,
            variant_id: variantId ?? null,
            quantity,
            product: {
              ...product,
              image_url: product.image_url ?? "",
            },
            variant: variant ?? undefined,
          };

          // 3. Optimistic update
          setCartItems((prev: CartItem[]) => {
            const existingIndex = prev.findIndex(
              (item: CartItem) =>
                item.product_id === productId && item.variant_id === variantId,
            );

            if (existingIndex >= 0) {
              const newQuantity = prev[existingIndex].quantity + quantity;
              if (newQuantity > availableStock) {
                toast.error(`Only ${availableStock} items available`);
                return prev;
              }
              const updated = [...prev];
              updated[existingIndex] = {
                ...updated[existingIndex],
                quantity: newQuantity,
              };
              return updated;
            }

            return [...prev, optimisticItem];
          });

          // 4. Track pending operation
          addPendingOperation({
            id: operationId,
            type: "add",
            timestamp: Date.now(),
            productId,
            variantId: variantId ?? undefined,
            quantity,
          });

          const timeout = setTimeout(() => {
            removePendingOperation(operationId);
          }, OPERATION_TIMEOUT);
          operationTimeoutsRef.current.set(operationId, timeout);

          // 5. Persist
          const currentUserId = userIdRef.current;

          if (!currentUserId) {
            // Guest
            const guestCart = getGuestCart();
            const existingIndex = guestCart.findIndex(
              (item) =>
                item.product_id === productId && item.variant_id === variantId,
            );

            if (existingIndex >= 0) {
              guestCart[existingIndex].quantity += quantity;
            } else {
              guestCart.push({ ...optimisticItem });
            }

            saveGuestCart(guestCart);
            toast.success("Added to cart!");
            return true;
          } else {
            // Authenticated
            let query = supabase
              .from("cart_items")
              .select("id, quantity")
              .eq("user_id", currentUserId)
              .eq("product_id", productId);

            if (variantId) {
              query = query.eq("variant_id", variantId);
            } else {
              query = query.is("variant_id", null);
            }

            const { data: existing } = await query.maybeSingle();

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
                user_id: currentUserId,
                product_id: productId,
                variant_id: variantId ?? null,
                quantity,
              });

              if (error) throw error;
            }

            await fetchCartItems(currentUserId);
            toast.success("Added to cart!");
            return true;
          }
        } catch (err) {
          logger.error("Error adding to cart", err);

          // FIX 5: rollback to the pre-captured snapshot instead of using the
          // stale closure value of cartItems.
          setCartItems(snapshotBeforeAdd);

          toast.error(
            err instanceof Error ? err.message : "Failed to add item to cart",
          );
          return false;
        } finally {
          // FIX 1: operationId is the same value declared above — cleanup always works.
          removePendingOperation(operationId);
          const timeout = operationTimeoutsRef.current.get(operationId);
          if (timeout) {
            clearTimeout(timeout);
            operationTimeoutsRef.current.delete(operationId);
          }
        }
      });
    },
    [
      fetchCartItems,
      addPendingOperation,
      removePendingOperation,
      queueAddToCart,
    ],
  );

  // Keep the ref in sync so the auth listener always has the latest version.
  useEffect(() => {
    addToCartRef.current = addToCart;
  }, [addToCart]);

  /**
   * FIX 6: updateQuantity
   *   – Capture original quantity before the async op.
   *   – Rollback via functional setState so we're never using a stale closure.
   */
  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number) => {
      if (quantity < 1 || quantity > 999) {
        toast.error("Invalid quantity");
        return;
      }

      // Capture original quantity for rollback before the optimistic update.
      const originalItem = cartItemsRef.current.find(
        (item: CartItem) => item.id === cartItemId,
      );
      if (!originalItem) {
        toast.error("Item not found");
        return;
      }

      const originalQuantity = originalItem.quantity;

      try {
        // 1. Optimistic update
        setCartItems((prev: CartItem[]) =>
          prev.map((item: CartItem) =>
            item.id === cartItemId ? { ...item, quantity } : item,
          ),
        );

        // 2. Guest user
        if (!userIdRef.current) {
          const guestCart = getGuestCart();
          const item = guestCart.find((i: CartItem) => i.id === cartItemId);
          if (item) {
            item.quantity = quantity;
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

        const currentUserId = userIdRef.current;
        if (currentUserId) {
          await fetchCartItems(currentUserId);
        }

        toast.success("Quantity updated");
      } catch (err) {
        logger.error("Error updating quantity", err);

        // FIX 6: rollback using the captured original quantity via functional setState.
        setCartItems((prev: CartItem[]) =>
          prev.map((item: CartItem) =>
            item.id === cartItemId
              ? { ...item, quantity: originalQuantity }
              : item,
          ),
        );

        toast.error("Failed to update quantity");
      }
    },
    [fetchCartItems],
  );

  /**
   * FIX 2: removeFromCart
   *   – Rollback simply restores the pre-captured originalItem.
   *   – Removed the broken `cartItems.find(...) === undefined` guard that
   *     always evaluated to false (stale closure) and blocked every rollback.
   */
  const removeFromCart = useCallback(
    async (cartItemId: string) => {
      // Capture before optimistic remove.
      const originalItem = cartItemsRef.current.find(
        (item: CartItem) => item.id === cartItemId,
      );
      if (!originalItem) {
        toast.error("Item not found");
        return;
      }

      try {
        // 1. Optimistic remove
        setCartItems((prev: CartItem[]) =>
          prev.filter((item: CartItem) => item.id !== cartItemId),
        );

        // 2. Guest user
        if (!userIdRef.current) {
          const guestCart = getGuestCart();
          const idx = guestCart.findIndex((i: CartItem) => i.id === cartItemId);
          if (idx >= 0) {
            guestCart.splice(idx, 1);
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

        const currentUserId = userIdRef.current;
        if (currentUserId) {
          await fetchCartItems(currentUserId);
        }

        toast.success("Item removed");
      } catch (err) {
        logger.error("Error removing from cart", err);

        // FIX 2: originalItem is always valid here; no broken guard needed.
        setCartItems((prev: CartItem[]) => [...prev, originalItem]);

        toast.error("Failed to remove item");
      }
    },
    [fetchCartItems],
  );

  /**
   * FIX 3: clearCart
   *   – Restore originalItems in the catch block (they were saved but never used).
   */
  const clearCart = useCallback(async () => {
    const originalItems = [...cartItemsRef.current];

    try {
      // Optimistic clear
      setCartItems([]);

      if (!userIdRef.current) {
        clearGuestCart();
        toast.success("Cart cleared");
        return;
      }

      const { error } = await supabase
        .from("cart_items")
        .delete()
        .eq("user_id", userIdRef.current);

      if (error) throw error;

      toast.success("Cart cleared");
    } catch (err) {
      logger.error("Error clearing cart", err);

      // FIX 3: actually restore the original items on failure.
      setCartItems(originalItems);

      toast.error("Failed to clear cart");
    }
  }, []);

  /**
   * Manual refetch
   */
  const refetch = useCallback(async () => {
    if (userIdRef.current) {
      await fetchCartItems(userIdRef.current);
    } else {
      await loadGuestCart();
    }
  }, [fetchCartItems, loadGuestCart]);

  // ---------------------------------------------------------------------------
  // Computed values
  // ---------------------------------------------------------------------------

  const cartCount = cartItems.reduce(
    (sum: number, item: CartItem) => sum + item.quantity,
    0,
  );
  const cartTotal = Number(
    cartItems
      .reduce((sum: number, item: CartItem) => {
        const price = getEffectiveUnitPrice(item.product, item.variant);
        return sum + Math.round(price * item.quantity * 100) / 100;
      }, 0)
      .toFixed(2),
  );

  const getItemById = useCallback(
    (id: string) => cartItems.find((item: CartItem) => item.id === id),
    [cartItems],
  );

  const hasItem = useCallback(
    (productId: string, variantId?: string | null) =>
      cartItems.some(
        (item: CartItem) =>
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
    pendingOperations, // FIX 7: now backed by state — consumers re-render on change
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
