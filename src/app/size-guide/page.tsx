import type { Metadata } from "next";
import Page from "@/legacy-pages/SizeGuide";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Size Guide — Fit & Measurements",
  description:
    "Use the LUXEES measurement and fit guide to find your ideal size across menswear, womenswear, and footwear.",
  path: "/size-guide",
});

export default function RoutePage() {
  return <Page />;
}
