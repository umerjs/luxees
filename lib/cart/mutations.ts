import { prisma } from "../prisma";
import { createClient as createServerClient } from "../supabase/server";
import {
  assertCartQuantity,
  assertId,
  CartError,
  type AddCartItemInput,
  type CartItem,
  type UpdateCartItemInput,
} from "./types";
import { getCartItemsPrisma } from "./queries";

async function requireUser(): Promise<string> {
  const client = await createServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error) throw error;
  if (!user)
    throw new CartError(
      "UNAUTHENTICATED",
      "You must be signed in to manage a saved cart.",
    );
  return user.id;
}

async function validateProductAndVariant(
  productId: string,
  variantId: string | null,
): Promise<number> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, stock: true },
  });
  if (!product)
    throw new CartError(
      "NOT_FOUND",
      "The selected product is no longer available.",
    );

  if (!variantId) return product.stock;

  const variant = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
    select: { id: true, stock: true },
  });
  if (!variant)
    throw new CartError(
      "NOT_FOUND",
      "The selected variant is not available for this product.",
    );
  return variant.stock;
}

export async function addCartItem(input: AddCartItemInput): Promise<CartItem> {
  assertId(input.productId, "Product");
  const quantity = input.quantity ?? 1;
  assertCartQuantity(quantity);
  const variantId = input.variantId ?? null;
  const userId = await requireUser();
  const availableStock = await validateProductAndVariant(
    input.productId,
    variantId,
  );

  const existing = await prisma.cartItem.findFirst({
    where: { userId, productId: input.productId, variantId },
    select: { id: true, quantity: true },
  });

  const nextQuantity = (existing?.quantity ?? 0) + quantity;
  assertCartQuantity(nextQuantity);
  if (nextQuantity > availableStock) {
    throw new CartError(
      "INSUFFICIENT_STOCK",
      "The requested quantity is not currently available.",
    );
  }

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: nextQuantity },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        userId,
        productId: input.productId,
        variantId,
        quantity,
      },
    });
  }

  const items = await getCartItemsPrisma(userId);
  const item = items.find(
    (entry) =>
      entry.product_id === input.productId && entry.variant_id === variantId,
  );
  if (!item)
    throw new CartError(
      "NOT_FOUND",
      "The cart item could not be loaded after saving.",
    );
  return item;
}

export async function updateCartItem(
  input: UpdateCartItemInput,
): Promise<CartItem> {
  assertId(input.itemId, "Cart item");
  assertCartQuantity(input.quantity);
  const userId = await requireUser();

  const current = await prisma.cartItem.findFirst({
    where: { id: input.itemId, userId },
    select: { id: true, productId: true, variantId: true },
  });
  if (!current)
    throw new CartError("NOT_FOUND", "The cart item could not be found.");

  const availableStock = await validateProductAndVariant(
    current.productId,
    current.variantId,
  );
  if (input.quantity > availableStock) {
    throw new CartError(
      "INSUFFICIENT_STOCK",
      "The requested quantity is not currently available.",
    );
  }

  await prisma.cartItem.update({
    where: { id: input.itemId },
    data: { quantity: input.quantity },
  });

  const item = (await getCartItemsPrisma(userId)).find(
    (entry) => entry.id === input.itemId,
  );
  if (!item)
    throw new CartError(
      "NOT_FOUND",
      "The cart item could not be loaded after saving.",
    );
  return item;
}

export async function removeCartItem(itemId: string): Promise<void> {
  assertId(itemId, "Cart item");
  const userId = await requireUser();
  const result = await prisma.cartItem.deleteMany({
    where: { id: itemId, userId },
  });
  if (!result.count) {
    throw new CartError("NOT_FOUND", "The cart item could not be found.");
  }
}

export async function clearCart(): Promise<void> {
  const userId = await requireUser();
  await prisma.cartItem.deleteMany({ where: { userId } });
}

export async function addCurrentUserCartItem(
  input: AddCartItemInput,
): Promise<CartItem> {
  return addCartItem(input);
}

export async function updateCurrentUserCartItem(
  input: UpdateCartItemInput,
): Promise<CartItem> {
  return updateCartItem(input);
}

export async function removeCurrentUserCartItem(
  itemId: string,
): Promise<void> {
  return removeCartItem(itemId);
}

export async function clearCurrentUserCart(): Promise<void> {
  return clearCart();
}
