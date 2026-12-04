import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import Page from "@/legacy-pages/Index";
import { buildPageMetadata, DEFAULT_DESCRIPTION } from "../../lib/seo/metadata";
import {
  createServerQueryClient,
  getFeaturedProductsSSR,
} from "../../lib/seo/serverData";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "LUXEES — Premium Fashion & Modern Luxury",
  description: DEFAULT_DESCRIPTION,
  path: "/",
  keywords: [
    "LUXEES",
    "luxury fashion Pakistan",
    "premium clothing",
    "designer fashion",
    "online clothing store",
  ],
});

export default async function RoutePage() {
  const queryClient = createServerQueryClient();
  const featuredProducts = await getFeaturedProductsSSR();
  queryClient.setQueryData(["featured-products"], featuredProducts);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Page />
    </HydrationBoundary>
  );
}
