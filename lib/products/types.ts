import type { Database } from "@/shared/lib/supabase/types";

export type ProductRow = Database["public"]["Tables"]["products"]["Row"];
export type ProductVariantRow =
  Database["public"]["Tables"]["product_variants"]["Row"];
export type ProductImageRow =
  Database["public"]["Tables"]["product_images"]["Row"];
export type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];

export type ProductWithRelations = ProductRow & {
  product_variants: ProductVariantRow[];
  product_images: ProductImageRow[];
};

export type ProductListItem = Pick<
  ProductRow,
  | "id"
  | "name"
  | "slug"
  | "category"
  | "price"
  | "sale_price"
  | "sale_ends_at"
  | "image_url"
  | "main_image"
  | "stock"
  | "is_featured"
  | "is_new_arrival"
  | "created_at"
>;

export interface ProductListFilters {
  search?: string;
  category?: string;
  featured?: boolean;
  newArrivals?: boolean;
  inStock?: boolean;
  limit?: number;
}

export interface ProductListResult {
  products: ProductListItem[];
  count: number | null;
}

export function getProductDisplayPrice(
  product: Pick<ProductRow, "price" | "sale_price" | "sale_ends_at">,
  now = new Date(),
) {
  const saleIsActive =
    product.sale_price !== null &&
    product.sale_ends_at !== null &&
    new Date(product.sale_ends_at).getTime() > now.getTime();

  return Number(saleIsActive ? product.sale_price : product.price);
}

export function getProductImage(
  product: Pick<ProductRow, "image_url" | "main_image">,
) {
  return product.main_image ?? product.image_url;
}

export function toProductListItem(product: ProductRow): ProductListItem {
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category,
    price: Number(product.price),
    sale_price: product.sale_price === null ? null : Number(product.sale_price),
    sale_ends_at: product.sale_ends_at,
    image_url: product.image_url,
    main_image: product.main_image,
    stock: product.stock,
    is_featured: product.is_featured,
    is_new_arrival: product.is_new_arrival,
    created_at: product.created_at,
  };
}
