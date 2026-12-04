import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../prisma";
import {
  type ProductListFilters,
  type ProductListItem,
  type ProductListResult,
  type ProductWithRelations,
} from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type PrismaProductWithRelations = Prisma.ProductGetPayload<{
  include: { variants: true; images: true };
}>;

function toIsoString(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

function mapPrismaProductToListItem(
  row: Pick<
    PrismaProductWithRelations,
    | "id"
    | "name"
    | "slug"
    | "category"
    | "price"
    | "salePrice"
    | "saleEndsAt"
    | "imageUrl"
    | "mainImage"
    | "stock"
    | "isFeatured"
    | "isNewArrival"
    | "createdAt"
  >,
): ProductListItem {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    price: Number(row.price),
    sale_price: row.salePrice === null ? null : Number(row.salePrice),
    sale_ends_at: toIsoString(row.saleEndsAt),
    image_url: row.imageUrl,
    main_image: row.mainImage,
    stock: row.stock,
    is_featured: row.isFeatured,
    is_new_arrival: row.isNewArrival,
    created_at: row.createdAt.toISOString(),
  };
}

function mapPrismaProductWithRelations(
  row: PrismaProductWithRelations,
): ProductWithRelations {
  return {
    id: row.id,
    category: row.category,
    description: row.description,
    image_url: row.imageUrl,
    is_featured: row.isFeatured,
    is_new_arrival: row.isNewArrival,
    main_image: row.mainImage,
    name: row.name,
    price: Number(row.price),
    sale_ends_at: toIsoString(row.saleEndsAt),
    sale_price: row.salePrice === null ? null : Number(row.salePrice),
    slug: row.slug,
    stock: row.stock,
    reserved: row.reserved,
    stripe_enabled: row.stripeEnabled,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    product_variants: row.variants.map((variant) => ({
      id: variant.id,
      product_id: variant.productId,
      color: variant.color,
      size: variant.size,
      price_adjustment:
        variant.priceAdjustment === null
          ? null
          : Number(variant.priceAdjustment),
      stock: variant.stock,
      reserved: variant.reserved,
      created_at: variant.createdAt.toISOString(),
    })),
    product_images: row.images.map((image) => ({
      id: image.id,
      product_id: image.productId,
      image_url: image.imageUrl,
      storage_path: image.storagePath ?? "",
      alt_text: image.altText,
      is_main: image.isMain,
      position: image.sortOrder ?? null,
      sort_order: image.sortOrder,
      created_at: toIsoString(image.createdAt),
    })),
  };
}

export async function listProductsPrisma(
  filters: ProductListFilters = {},
): Promise<ProductListResult> {
  const where: Prisma.ProductWhereInput = {};

  if (filters.search?.trim()) {
    const search = filters.search.trim();
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { category: { contains: search, mode: "insensitive" } },
    ];
  }

  const category = filters.category?.trim();
  if (category && category !== "All") {
    where.category = category;
  }

  if (filters.featured !== undefined) {
    where.isFeatured = filters.featured;
  }

  if (filters.newArrivals !== undefined) {
    where.isNewArrival = filters.newArrivals;
  }

  if (filters.inStock) {
    where.stock = { gt: 0 };
  }

  const take =
    filters.limit !== undefined && Number.isFinite(filters.limit)
      ? Math.max(1, Math.min(Math.trunc(filters.limit), 100))
      : undefined;

  const [rows, count] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug: true,
        category: true,
        price: true,
        salePrice: true,
        saleEndsAt: true,
        imageUrl: true,
        mainImage: true,
        stock: true,
        isFeatured: true,
        isNewArrival: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      take,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products: rows.map(mapPrismaProductToListItem),
    count,
  };
}

export async function getProductBySlugPrisma(
  slug: string,
): Promise<ProductWithRelations | null> {
  const row = await prisma.product.findUnique({
    where: { slug },
    include: {
      variants: { orderBy: { createdAt: "asc" } },
      images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });

  return row ? mapPrismaProductWithRelations(row) : null;
}

export async function getProductByIdPrisma(
  id: string,
): Promise<ProductWithRelations | null> {
  if (!UUID_RE.test(id)) return null;

  const row = await prisma.product.findUnique({
    where: { id },
    include: {
      variants: { orderBy: { createdAt: "asc" } },
      images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });

  return row ? mapPrismaProductWithRelations(row) : null;
}

export async function listProductsServer(
  filters: ProductListFilters = {},
): Promise<ProductListResult> {
  return listProductsPrisma(filters);
}

export async function getProductBySlugServer(
  slug: string,
): Promise<ProductWithRelations | null> {
  return getProductBySlugPrisma(slug);
}

export async function getProductByIdServer(
  id: string,
): Promise<ProductWithRelations | null> {
  return getProductByIdPrisma(id);
}

export async function getProductBySlugOrIdServer(
  slugOrId: string,
): Promise<ProductWithRelations | null> {
  const bySlug = await getProductBySlugPrisma(slugOrId);
  if (bySlug) return bySlug;
  return getProductByIdPrisma(slugOrId);
}

export async function getFeaturedProducts(limit = 6) {
  return listProductsServer({ featured: true, limit });
}

export async function getNewArrivalProducts(limit = 50) {
  return listProductsServer({ newArrivals: true, limit });
}
