import { QueryClient } from "@tanstack/react-query";
import { withCache } from "../cache/redis";
import { isPrismaConfigured, prisma } from "../prisma";
import {
  getProductBySlugOrIdServer,
  listProductsServer,
} from "../products/queries";
import { getReviewSummaryServer } from "../reviews/queries";
import { createClient as createServerClient } from "../supabase/server";

export function createServerQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
      },
    },
  });
}

export async function getFeaturedProductsSSR() {
  try {
    const cached = await withCache(
      "ssr:featured-products",
      async () => {
        const { products } = await listProductsServer({
          featured: true,
          limit: 6,
        });
        return products;
      },
      {
        namespace: "ssr",
        shardKey: "featured",
        ttlSeconds: 60,
        l1TtlSeconds: 20,
        tags: ["products"],
      },
    );
    return cached.data;
  } catch {
    return [];
  }
}

export async function getCategoriesSSR(): Promise<
  Array<{ name: string; slug: string; description: string | null }>
> {
  try {
    const cached = await withCache(
      "ssr:categories",
      async () => {
        if (isPrismaConfigured()) {
          return prisma.category.findMany({
            where: { active: true },
            select: { name: true, slug: true, description: true },
            orderBy: { name: "asc" },
            take: 200,
          });
        }
        const supabase = await createServerClient();
        const { data, error } = await supabase
          .from("categories")
          .select("name, slug, description")
          .eq("active", true)
          .order("name")
          .limit(200);
        if (error) return [];
        return data ?? [];
      },
      {
        namespace: "ssr",
        shardKey: "categories",
        ttlSeconds: 300,
        l1TtlSeconds: 60,
        tags: ["categories"],
      },
    );
    return cached.data;
  } catch {
    return [];
  }
}

export async function getProductDetailsSSR(slugOrId: string) {
  const trimmed = slugOrId.trim();
  if (!trimmed) return null;

  try {
    const cached = await withCache(
      `ssr:product:${trimmed.toLowerCase()}`,
      async () => {
        const product = await getProductBySlugOrIdServer(trimmed);
        if (!product) {
          throw new Error("__NOT_FOUND__");
        }
        const summary = await getReviewSummaryServer(product.id);
        const images =
          product.product_images.length > 0
            ? product.product_images.map((img) => img.image_url)
            : product.image_url
              ? [product.image_url]
              : [];

        return {
          product,
          images,
          variants: product.product_variants,
          rating: {
            average: summary.averageRating,
            count: summary.totalReviews,
          },
        };
      },
      {
        namespace: "ssr:product",
        shardKey: trimmed.toLowerCase(),
        ttlSeconds: 120,
        l1TtlSeconds: 30,
        tags: ["products", `product:${trimmed.toLowerCase()}`],
      },
    ).catch((err: unknown) => {
      if (err instanceof Error && err.message === "__NOT_FOUND__") {
        return null;
      }
      throw err;
    });

    return cached?.data ?? null;
  } catch {
    return null;
  }
}

export async function getBlogPostsSSR() {
  try {
    const cached = await withCache(
      "ssr:blog-posts",
      async () => {
        const supabase = await createServerClient();
        const { data, error } = await supabase
          .from("blog_posts")
          .select("*")
          .eq("published", true)
          .order("published_at", { ascending: false, nullsFirst: false })
          .order("created_at", { ascending: false })
          .limit(50);
        if (error) return [];
        return data ?? [];
      },
      {
        namespace: "ssr",
        shardKey: "blog",
        ttlSeconds: 180,
        l1TtlSeconds: 30,
        tags: ["blog"],
      },
    );
    return cached.data;
  } catch {
    return [];
  }
}

export async function getBlogPostBySlugSSR(slug: string) {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  try {
    const cached = await withCache(
      `ssr:blog:${trimmed.toLowerCase()}`,
      async () => {
        const supabase = await createServerClient();
        const { data, error } = await supabase
          .from("blog_posts")
          .select("*")
          .eq("slug", trimmed)
          .eq("published", true)
          .maybeSingle();
        if (error || !data) {
          throw new Error("__NOT_FOUND__");
        }
        return data;
      },
      {
        namespace: "ssr:blog",
        shardKey: trimmed.toLowerCase(),
        ttlSeconds: 300,
        l1TtlSeconds: 60,
        tags: ["blog", `blog:${trimmed.toLowerCase()}`],
      },
    ).catch((err: unknown) => {
      if (err instanceof Error && err.message === "__NOT_FOUND__") {
        return null;
      }
      throw err;
    });

    return cached?.data ?? null;
  } catch {
    return null;
  }
}

export async function getSitemapEntriesData(): Promise<{
  products: Array<{ id: string; slug: string | null; updatedAt: Date }>;
  categories: Array<{ slug: string; updatedAt: Date }>;
  posts: Array<{ slug: string; updatedAt: Date }>;
}> {
  const result: {
    products: Array<{ id: string; slug: string | null; updatedAt: Date }>;
    categories: Array<{ slug: string; updatedAt: Date }>;
    posts: Array<{ slug: string; updatedAt: Date }>;
  } = {
    products: [],
    categories: [],
    posts: [],
  };

  try {
    if (isPrismaConfigured()) {
      const [products, categories] = await Promise.all([
        prisma.product.findMany({
          select: { id: true, slug: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 1000,
        }),
        prisma.category.findMany({
          where: { active: true },
          select: { slug: true, updatedAt: true },
          take: 200,
        }),
      ]);
      result.products = products;
      result.categories = categories;
    } else if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabase = await createServerClient();
      const [prodRes, catRes] = await Promise.all([
        supabase
          .from("products")
          .select("id, slug, updated_at")
          .order("updated_at", { ascending: false })
          .limit(1000),
        supabase
          .from("categories")
          .select("slug, updated_at")
          .eq("active", true)
          .limit(200),
      ]);
      result.products = (prodRes.data ?? []).map((p) => ({
        id: p.id,
        slug: p.slug,
        updatedAt: p.updated_at ? new Date(p.updated_at) : new Date(),
      }));
      result.categories = (catRes.data ?? []).map((c) => ({
        slug: c.slug,
        updatedAt: c.updated_at ? new Date(c.updated_at) : new Date(),
      }));
    }
  } catch {
    // Graceful fallback during offline static builds
  }

  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const supabase = await createServerClient();
      const { data } = await supabase
        .from("blog_posts")
        .select("slug, updated_at, published_at")
        .eq("published", true)
        .limit(500);
      result.posts = (data ?? [])
        .filter((post) => Boolean(post.slug))
        .map((post) => ({
          slug: post.slug,
          updatedAt: new Date(post.updated_at || post.published_at || Date.now()),
        }));
    }
  } catch {
    // Graceful fallback
  }

  return result;
}
