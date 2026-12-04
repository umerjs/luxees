import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import Page from "@/legacy-pages/Products";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "../../../lib/seo/metadata";
import {
  createServerQueryClient,
  getCategoriesSSR,
} from "../../../lib/seo/serverData";

export const revalidate = 60;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; search?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const category = params.category?.trim();
  const search = params.search?.trim();

  if (search) {
    return buildPageMetadata({
      title: `Search: ${search} — Shop Collection`,
      description: `Browse LUXEES fashion results matching "${search}".`,
      path: "/products",
      noIndex: true,
    });
  }

  if (category && category.toLowerCase() !== "all") {
    const label = category.charAt(0).toUpperCase() + category.slice(1);
    return buildPageMetadata({
      title: `${label} Collection — Luxury Fashion`,
      description: `Shop curated ${label} luxury fashion, apparel, and seasonal pieces at LUXEES.`,
      path: `/products?category=${encodeURIComponent(category)}`,
      keywords: [label, `${label} fashion`, "LUXEES", "luxury apparel"],
    });
  }

  return buildPageMetadata({
    title: "Shop All Collections — Luxury Fashion",
    description:
      "Explore our complete luxury fashion catalog across menswear, womenswear, footwear, and accessories.",
    path: "/products",
    keywords: ["shop LUXEES", "luxury fashion catalog", "designer clothing"],
  });
}

export default async function RoutePage() {
  const queryClient = createServerQueryClient();
  const categories = await getCategoriesSSR();
  queryClient.setQueryData(["categories"], categories);

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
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
