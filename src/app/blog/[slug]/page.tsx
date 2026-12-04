import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page from "@/legacy-pages/BlogPost";
import {
  buildBreadcrumbJsonLd,
  buildNoIndexMetadata,
  buildPageMetadata,
  resolveAbsoluteUrl,
  SITE_NAME,
} from "../../../../lib/seo/metadata";
import {
  createServerQueryClient,
  getBlogPostBySlugSSR,
} from "../../../../lib/seo/serverData";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlugSSR(slug);

  if (!post) {
    return buildNoIndexMetadata("Article Not Found");
  }

  return buildPageMetadata({
    title: post.title,
    description:
      post.excerpt?.trim() ||
      `${post.title} — editorial story on ${SITE_NAME}.`,
    path: `/blog/${encodeURIComponent(post.slug)}`,
    image: post.image_url,
    type: "article",
    publishedTime: post.published_at || post.created_at,
    modifiedTime: post.updated_at || post.published_at || post.created_at,
  });
}

export default async function RoutePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlugSSR(slug);

  if (!post) {
    notFound();
  }

  const queryClient = createServerQueryClient();
  queryClient.setQueryData(["blog-post", slug], post);

  const postPath = `/blog/${encodeURIComponent(post.slug)}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt?.trim() || post.title,
    url: resolveAbsoluteUrl(postPath),
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    author: {
      "@type": "Person",
      name: post.author?.trim() || `${SITE_NAME} Editorial`,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: resolveAbsoluteUrl("/android-chrome-512x512.png"),
      },
    },
    ...(post.image_url ? { image: resolveAbsoluteUrl(post.image_url) } : {}),
  };

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
    { name: post.title, path: postPath },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <HydrationBoundary state={dehydrate(queryClient)}>
        <Page />
      </HydrationBoundary>
    </>
  );
}
