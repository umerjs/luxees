import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Page from "@/legacy-pages/ProductDetail";
import {
  buildBreadcrumbJsonLd,
  buildNoIndexMetadata,
  buildPageMetadata,
  buildProductJsonLd,
} from "../../../../lib/seo/metadata";
import {
  createServerQueryClient,
  getProductDetailsSSR,
} from "../../../../lib/seo/serverData";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const details = await getProductDetailsSSR(id);

  if (!details) {
    return buildNoIndexMetadata("Product Not Found");
  }

  const { product, images } = details;
  const canonicalSlug = product.slug || product.id;

  return buildPageMetadata({
    title: product.name,
    description:
      product.description?.trim() ||
      `Shop ${product.name} in ${product.category} at LUXEES.`,
    path: `/products/${encodeURIComponent(canonicalSlug)}`,
    image: images[0] || product.image_url,
    keywords: [product.name, product.category, "LUXEES", "luxury fashion"],
  });
}

export default async function RoutePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const details = await getProductDetailsSSR(id);

  if (!details) {
    notFound();
  }

  const queryClient = createServerQueryClient();
  queryClient.setQueryData(["product", id], details);

  const { product, images, rating } = details;
  const canonicalPath = `/products/${encodeURIComponent(product.slug || product.id)}`;

  const productJsonLd = buildProductJsonLd({
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    image: images[0] || product.image_url,
    price: product.price,
    salePrice: product.sale_price,
    saleEndsAt: product.sale_ends_at,
    stock: product.stock,
    category: product.category,
    ratingAverage: rating.average,
    ratingCount: rating.count,
  });

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    {
      name: product.category,
      path: `/products?category=${encodeURIComponent(product.category)}`,
    },
    { name: product.name, path: canonicalPath },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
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
