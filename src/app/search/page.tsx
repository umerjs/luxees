import type { Metadata } from "next";
import Page from "@/legacy-pages/Search";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Search Catalog",
  description: "Search LUXEES luxury apparel, footwear, and accessories.",
  path: "/search",
  noIndex: true,
});

export default function RoutePage() {
  return <Page />;
}
