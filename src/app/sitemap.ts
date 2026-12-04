import type { MetadataRoute } from "next";
import { getSiteUrl } from "../../lib/seo/metadata";
import { getSitemapEntriesData } from "../../lib/seo/serverData";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/products", changeFrequency: "daily", priority: 0.9 },
    { path: "/new-arrivals", changeFrequency: "daily", priority: 0.9 },
    { path: "/sale", changeFrequency: "daily", priority: 0.9 },
    { path: "/blog", changeFrequency: "weekly", priority: 0.8 },
    { path: "/about", changeFrequency: "monthly", priority: 0.6 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
    { path: "/careers", changeFrequency: "monthly", priority: 0.6 },
    { path: "/faq", changeFrequency: "monthly", priority: 0.5 },
    { path: "/shipping", changeFrequency: "monthly", priority: 0.5 },
    { path: "/returns", changeFrequency: "monthly", priority: 0.5 },
    { path: "/size-guide", changeFrequency: "monthly", priority: 0.5 },
    { path: "/track-order", changeFrequency: "monthly", priority: 0.4 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  ];

  const { products, categories, posts } = await getSitemapEntriesData();

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  for (const category of categories) {
    entries.push({
      url: `${siteUrl}/products?category=${encodeURIComponent(category.slug)}`,
      lastModified: category.updatedAt,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  for (const product of products) {
    const identifier = product.slug || product.id;
    entries.push({
      url: `${siteUrl}/products/${encodeURIComponent(identifier)}`,
      lastModified: product.updatedAt,
      changeFrequency: "daily",
      priority: 0.8,
    });
  }

  for (const post of posts) {
    entries.push({
      url: `${siteUrl}/blog/${encodeURIComponent(post.slug)}`,
      lastModified: post.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
