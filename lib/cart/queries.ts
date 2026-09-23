import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../supabase/server";
import type { Database } from "@/shared/lib/supabase/types";
import {
  CART_ITEM_SELECT,
  summarizeCart,
  type CartItem,
  type CartSummary,
} from "./types";

export type CartDatabaseClient = SupabaseClient<Database>;

type CartItemResponse = Omit<CartItem, "product" | "variant"> & {
  product: CartItem["product"] | CartItem["product"][];
  variant: CartItem["variant"] | CartItem["variant"][];
};

function normalizeItems(rows: CartItemResponse[] | null): CartItem[] {
  return (rows ?? []).map((row) => ({
    ...row,
    product: Array.isArray(row.product) ? row.product[0] ?? null : row.product,
    variant: Array.isArray(row.variant) ? row.variant[0] ?? null : row.variant,
  }));
}

export async function getCartItems(
  client: CartDatabaseClient,
  userId: string,
): Promise<CartItem[]> {
  const { data, error } = await client
    .from("cart_items")
    .select(CART_ITEM_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return normalizeItems(data as unknown as CartItemResponse[] | null);
}

export async function getCartSummary(
  client: CartDatabaseClient,
  userId: string,
): Promise<CartSummary> {
  return summarizeCart(await getCartItems(client, userId));
}

export async function getCurrentUserCart(): Promise<CartSummary> {
  const client = await createServerClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error) throw error;
  if (!user) return { items: [], itemCount: 0, subtotal: 0 };
  return getCartSummary(client, user.id);
}
