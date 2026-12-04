import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import Page from "@/legacy-pages/Blog";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "../../../lib/seo/metadata";
import {
  createServerQueryClient,
  getBlogPostsSSR,
} from "../../../lib/seo/serverData";

export const revalidate = 120;

export const metadata: Metadata = buildPageMetadata({
  title: "Fashion Journal — Style Tips & Trends",
  description:
    "Discover the latest luxury fashion trends, editorial lookbooks, and styling guides on the LUXEES blog.",
  path: "/blog",
  keywords: ["LUXEES blog", "fashion trends", "style tips", "luxury lookbook"],
});

export default async function RoutePage() {
  const queryClient = createServerQueryClient();
  const posts = await getBlogPostsSSR();
  queryClient.setQueryData(["blog-posts"], posts);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Blog", path: "/blog" },
  ]);

  return (
    <>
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
