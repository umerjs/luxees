import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createServerClient } from "../supabase/server";
import type { Database } from "@/shared/lib/supabase/types";
import {
  toProductListItem,
  type ProductListFilters,
  type ProductListResult,
  type ProductRow,
  type ProductWithRelations,
} from "./types";

export type DatabaseClient = SupabaseClient<Database>;

const PRODUCT_LIST_COLUMNS =
  "id, name, slug, category, price, sale_price, sale_ends_at, image_url, main_image, stock, is_featured, is_new_arrival, created_at";

export async function listProducts(
  client: DatabaseClient,
  filters: ProductListFilters = {},
): Promise<ProductListResult> {
  let query = client
    .from("products")
    .select(PRODUCT_LIST_COLUMNS, { count: "exact" });

  if (filters.search?.trim()) {
    const search = filters.search.trim().replace(/[%_]/g, "\\$&");
    query = query.or(`name.ilike.%${search}%,category.ilike.%${search}%`);
  }

  if (filters.category && filters.category !== "All") {
    query = query.eq("category", filters.category);
  }

  if (filters.featured !== undefined) {
    query = query.eq("is_featured", filters.featured);
  }

  if (filters.newArrivals !== undefined) {
    query = query.eq("is_new_arrival", filters.newArrivals);
  }

  if (filters.inStock) {
    query = query.gt("stock", 0);
  }

  query = query.order("created_at", { ascending: false });

  if (filters.limit !== undefined) {
    query = query.limit(Math.max(1, Math.min(filters.limit, 100)));
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    products: ((data ?? []) as ProductRow[]).map(toProductListItem),
    count,
  };
}

export async function getProductBySlug(
  client: DatabaseClient,
  slug: string,
): Promise<ProductWithRelations | null> {
  const { data, error } = await client
    .from("products")
    .select("*, product_variants(*), product_images(*)")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data as ProductWithRelations | null;
}

export async function getProductById(
  client: DatabaseClient,
  id: string,
): Promise<ProductWithRelations | null> {
  const { data, error } = await client
    .from("products")
    .select("*, product_variants(*), product_images(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data as ProductWithRelations | null;
}

export async function getFeaturedProducts(limit = 6) {
  const client = await createServerClient();
  return listProducts(client, { featured: true, limit });
}

export async function getNewArrivalProducts(limit = 50) {
  const client = await createServerClient();
  return listProducts(client, { newArrivals: true, limit });
}
