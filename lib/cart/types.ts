import type { Database } from "@/shared/lib/supabase/types";

export type CartRow = Database["public"]["Tables"]["cart_items"]["Row"];
export type CartInsert = Database["public"]["Tables"]["cart_items"]["Insert"];
export type CartUpdate = Database["public"]["Tables"]["cart_items"]["Update"];

export interface CartProduct {
  id: string;
  name: string;
  price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  image_url: string | null;
  stock: number;
  category: string;
}

export interface CartVariant {
  id: string;
  product_id: string;
  size: string | null;
  color: string | null;
  price_adjustment: number | null;
  stock: number;
}

export interface CartItem extends CartRow {
  product: CartProduct | null;
  variant: CartVariant | null;
}

export interface CartSummary {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

export interface AddCartItemInput {
  productId: string;
  variantId?: string | null;
  quantity?: number;
}

export interface UpdateCartItemInput {
  itemId: string;
  quantity: number;
}

export interface CartAvailability {
  available: boolean;
  availableQuantity: number;
  requestedQuantity: number;
}

export interface CartMutationResult {
  item: CartItem | null;
}

export type CartErrorCode =
  "UNAUTHENTICATED" | "INVALID_INPUT" | "NOT_FOUND" | "INSUFFICIENT_STOCK";

export class CartError extends Error {
  constructor(
    public readonly code: CartErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "CartError";
  }
}

export function getCartUnitPrice(
  item: Pick<CartItem, "product" | "variant">,
): number {
  const product = item.product;
  if (!product) return 0;

  const saleIsActive =
    product.sale_price !== null &&
    product.sale_ends_at !== null &&
    new Date(product.sale_ends_at).getTime() > Date.now();
  const basePrice = saleIsActive
    ? (product.sale_price ?? product.price)
    : product.price;
  return Math.max(0, basePrice + (item.variant?.price_adjustment ?? 0));
}

export function summarizeCart(items: CartItem[]): CartSummary {
  const subtotal = items.reduce(
    (total, item) => total + getCartUnitPrice(item) * item.quantity,
    0,
  );

  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotal: Number(subtotal.toFixed(2)),
  };
}

export const CART_ITEM_SELECT = `
  id,
  user_id,
  product_id,
  variant_id,
  quantity,
  created_at,
  updated_at,
  product:products!cart_items_product_id_fkey (
    id, name, price, sale_price, sale_ends_at, image_url, stock, category
  ),
  variant:product_variants!cart_items_variant_id_fkey (
    id, product_id, size, color, price_adjustment, stock
  )
` as const;

export const CART_QUANTITY_MAX = 999;

export function assertCartQuantity(quantity: number): void {
  if (
    !Number.isSafeInteger(quantity) ||
    quantity < 1 ||
    quantity > CART_QUANTITY_MAX
  ) {
    throw new CartError("INVALID_INPUT", "Cart quantity is invalid.");
  }
}

export function assertId(value: string, field: string): void {
  if (!value || value.length > 128) {
    throw new CartError("INVALID_INPUT", `${field} is invalid.`);
  }
}

export function isCartItem(value: unknown): value is CartItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    "quantity" in value
  );
}

export function cartItemErrorMessage(error: unknown): string {
  if (error instanceof CartError) return error.message;
  return "We couldn't update your cart. Please try again.";
}

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type VariantRow =
  Database["public"]["Tables"]["product_variants"]["Row"];
