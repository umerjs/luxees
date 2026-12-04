import { getReadPrisma } from "../prisma";

export interface BlogPostDTO {
  id: string;
  title: string;
  slug: string;
  author: string;
  excerpt: string | null;
  content: string;
  image_url: string | null;
  category: string;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function listPublishedBlogPostsPrisma(
  limit = 50,
): Promise<BlogPostDTO[]> {
  const take = Math.max(1, Math.min(Math.trunc(limit), 200));
  const rows = await getReadPrisma().blogPost.findMany({
    where: { published: true },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take,
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    author: row.author,
    excerpt: row.excerpt,
    content: row.content,
    image_url: row.imageUrl,
    category: row.category,
    published: row.published,
    published_at: row.publishedAt ? row.publishedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  }));
}

export async function getBlogPostBySlugPrisma(
  slug: string,
): Promise<BlogPostDTO | null> {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  const row = await getReadPrisma().blogPost.findFirst({
    where: { slug: trimmed, published: true },
  });
  if (!row) return null;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    author: row.author,
    excerpt: row.excerpt,
    content: row.content,
    image_url: row.imageUrl,
    category: row.category,
    published: row.published,
    published_at: row.publishedAt ? row.publishedAt.toISOString() : null,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function listPublishedBlogPostsServer(
  limit = 50,
): Promise<BlogPostDTO[]> {
  return listPublishedBlogPostsPrisma(limit);
}

export async function getBlogPostBySlugServer(
  slug: string,
): Promise<BlogPostDTO | null> {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  return getBlogPostBySlugPrisma(trimmed);
}
