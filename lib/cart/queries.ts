import type { SupabaseClient } from "@supabase/supabase-js";
import { isPrismaConfigured, prisma } from "../prisma";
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

export async function getCartSummaryPrisma(
  userId: string,
): Promise<CartSummary> {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          price: true,
          salePrice: true,
          saleEndsAt: true,
          imageUrl: true,
          stock: true,
          category: true,
        },
      },
      variant: {
        select: {
          id: true,
          productId: true,
          size: true,
          color: true,
          priceAdjustment: true,
          stock: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const items: CartItem[] = rows.map((row) => ({
    id: row.id,
    user_id: row.userId,
    product_id: row.productId,
    variant_id: row.variantId,
    quantity: row.quantity,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    product: row.product
      ? {
          id: row.product.id,
          name: row.product.name,
          price: Number(row.product.price),
          sale_price:
            row.product.salePrice === null
              ? null
              : Number(row.product.salePrice),
          sale_ends_at: row.product.saleEndsAt
            ? row.product.saleEndsAt.toISOString()
            : null,
          image_url: row.product.imageUrl,
          stock: row.product.stock,
          category: row.product.category,
        }
      : null,
    variant: row.variant
      ? {
          id: row.variant.id,
          product_id: row.variant.productId,
          size: row.variant.size,
          color: row.variant.color,
          price_adjustment:
            row.variant.priceAdjustment === null
              ? null
              : Number(row.variant.priceAdjustment),
          stock: row.variant.stock,
        }
      : null,
  }));

  return summarizeCart(items);
}

export async function getCurrentUserCart(): Promise<CartSummary> {
  const client = await createServerClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error) throw error;
  if (!user) return { items: [], itemCount: 0, subtotal: 0 };

  if (!isPrismaConfigured()) {
    return getCartSummary(client, user.id);
  }

  return getCartSummaryPrisma(user.id);
}
