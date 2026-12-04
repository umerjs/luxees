import type { Metadata } from "next";
import Page from "@/legacy-pages/NewArrivals";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "../../../lib/seo/metadata";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "New Arrivals — Latest Collections",
  description:
    "Discover the latest luxury fashion arrivals at LUXEES. Fresh styles, tailored silhouettes, and seasonal essentials.",
  path: "/new-arrivals",
  keywords: ["new arrivals", "LUXEES new collection", "latest fashion"],
});

export default function RoutePage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "New Arrivals", path: "/new-arrivals" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Page />
    </>
  );
}
