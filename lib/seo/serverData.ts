import { QueryClient } from "@tanstack/react-query";
import {
  getBlogPostBySlugServer,
  listPublishedBlogPostsServer,
} from "../blog/queries";
import { withCache } from "../cache/redis";
import { prisma } from "../prisma";
import {
  getProductBySlugOrIdServer,
  listProductsServer,
} from "../products/queries";
import { getReviewSummaryServer } from "../reviews/queries";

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
        return prisma.category.findMany({
          where: { active: true },
          select: { name: true, slug: true, description: true },
          orderBy: { name: "asc" },
          take: 200,
        });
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
      () => listPublishedBlogPostsServer(50),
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
        const post = await getBlogPostBySlugServer(trimmed);
        if (!post) {
          throw new Error("__NOT_FOUND__");
        }
        return post;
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
    const [products, categories, posts] = await Promise.all([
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
      prisma.blogPost.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true, publishedAt: true },
        take: 500,
      }),
    ]);
    result.products = products;
    result.categories = categories;
    result.posts = posts.map((post) => ({
      slug: post.slug,
      updatedAt: post.updatedAt || post.publishedAt || new Date(),
    }));
    return result;
  } catch {
    // Graceful fallback during offline static builds
  }

  return result;
}
