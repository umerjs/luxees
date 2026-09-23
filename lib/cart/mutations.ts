import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../supabase/server";
import type { Database } from "@/shared/lib/supabase/types";
import {
  assertCartQuantity,
  assertId,
  CartError,
  type AddCartItemInput,
  type CartItem,
  type UpdateCartItemInput,
} from "./types";
import { getCartItems } from "./queries";

export type CartMutationClient = SupabaseClient<Database>;

async function requireUser(client: CartMutationClient): Promise<string> {
  const { data: { user }, error } = await client.auth.getUser();
  if (error) throw error;
  if (!user) throw new CartError("UNAUTHENTICATED", "You must be signed in to manage a saved cart.");
  return user.id;
}

async function validateProductAndVariant(
  client: CartMutationClient,
  productId: string,
  variantId: string | null,
): Promise<number> {
  const { data: product, error: productError } = await client
    .from("products")
    .select("id, stock")
    .eq("id", productId)
    .maybeSingle();
  if (productError) throw productError;
  if (!product) throw new CartError("NOT_FOUND", "The selected product is no longer available.");

  if (!variantId) return product.stock;

  const { data: variant, error: variantError } = await client
    .from("product_variants")
    .select("id, product_id, stock")
    .eq("id", variantId)
    .eq("product_id", productId)
    .maybeSingle();
  if (variantError) throw variantError;
  if (!variant) throw new CartError("NOT_FOUND", "The selected variant is not available for this product.");
  return variant.stock;
}

export async function addCartItem(
  client: CartMutationClient,
  input: AddCartItemInput,
): Promise<CartItem> {
  assertId(input.productId, "Product");
  const quantity = input.quantity ?? 1;
  assertCartQuantity(quantity);
  const variantId = input.variantId ?? null;
  const userId = await requireUser(client);
  const availableStock = await validateProductAndVariant(client, input.productId, variantId);

  let existingQuery = client
    .from("cart_items")
    .select("id, quantity")
    .eq("user_id", userId)
    .eq("product_id", input.productId);
  existingQuery = variantId === null
    ? existingQuery.is("variant_id", null)
    : existingQuery.eq("variant_id", variantId);

  const { data: existing, error: existingError } = await existingQuery.maybeSingle();
  if (existingError) throw existingError;

  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  assertCartQuantity(nextQuantity);
  if (nextQuantity > availableStock) {
    throw new CartError("INSUFFICIENT_STOCK", "The requested quantity is not currently available.");
  }

  if (existing) {
    const { error } = await client
      .from("cart_items")
      .update({ quantity: nextQuantity, updated_at: new Date().toISOString() })
      .eq("id", existing.id)
      .eq("user_id", userId);
    if (error) throw error;
  } else {
    const { error } = await client.from("cart_items").insert({
      user_id: userId,
      product_id: input.productId,
      variant_id: variantId,
      quantity,
    });
    if (error) throw error;
  }

  const items = await getCartItems(client, userId);
  const item = items.find((entry) => entry.product_id === input.productId && entry.variant_id === variantId);
  if (!item) throw new CartError("NOT_FOUND", "The cart item could not be loaded after saving.");
  return item;
}

export async function updateCartItem(
  client: CartMutationClient,
  input: UpdateCartItemInput,
): Promise<CartItem> {
  assertId(input.itemId, "Cart item");
  assertCartQuantity(input.quantity);
  const userId = await requireUser(client);

  const { data: current, error: currentError } = await client
    .from("cart_items")
    .select("id, product_id, variant_id")
    .eq("id", input.itemId)
    .eq("user_id", userId)
    .maybeSingle();
  if (currentError) throw currentError;
  if (!current) throw new CartError("NOT_FOUND", "The cart item could not be found.");

  const availableStock = await validateProductAndVariant(client, current.product_id, current.variant_id);
  if (input.quantity > availableStock) {
    throw new CartError("INSUFFICIENT_STOCK", "The requested quantity is not currently available.");
  }

  const { error } = await client
    .from("cart_items")
    .update({ quantity: input.quantity, updated_at: new Date().toISOString() })
    .eq("id", input.itemId)
    .eq("user_id", userId);
  if (error) throw error;

  const item = (await getCartItems(client, userId)).find((entry) => entry.id === input.itemId);
  if (!item) throw new CartError("NOT_FOUND", "The cart item could not be loaded after saving.");
  return item;
}

export async function removeCartItem(client: CartMutationClient, itemId: string): Promise<void> {
  assertId(itemId, "Cart item");
  const userId = await requireUser(client);
  const { error } = await client.from("cart_items").delete().eq("id", itemId).eq("user_id", userId);
  if (error) throw error;
}

export async function clearCart(client: CartMutationClient): Promise<void> {
  const userId = await requireUser(client);
  const { error } = await client.from("cart_items").delete().eq("user_id", userId);
  if (error) throw error;
}

export async function addCurrentUserCartItem(input: AddCartItemInput): Promise<CartItem> {
  return addCartItem(await createServerClient(), input);
}

export async function updateCurrentUserCartItem(input: UpdateCartItemInput): Promise<CartItem> {
  return updateCartItem(await createServerClient(), input);
}

export async function removeCurrentUserCartItem(itemId: string): Promise<void> {
  return removeCartItem(await createServerClient(), itemId);
}

export async function clearCurrentUserCart(): Promise<void> {
  return clearCart(await createServerClient());
}
