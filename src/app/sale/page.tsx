import type { Metadata } from "next";
import Page from "@/legacy-pages/Sale";
import {
  buildBreadcrumbJsonLd,
  buildPageMetadata,
} from "../../../lib/seo/metadata";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Seasonal Sale — Exclusive Luxury Offers",
  description:
    "Shop exclusive discounts and limited-time luxury fashion offers at LUXEES.",
  path: "/sale",
  keywords: ["LUXEES sale", "luxury fashion discounts", "seasonal deals"],
});

export default function RoutePage() {
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Sale", path: "/sale" },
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
