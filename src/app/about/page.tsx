import type { Metadata } from "next";
import Page from "@/legacy-pages/AboutUs";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "About LUXEES — Our Story & Craftsmanship",
  description:
    "Learn about LUXEES, our commitment to timeless craftsmanship, curated fabrics, and modern luxury fashion.",
  path: "/about",
});

export default function RoutePage() {
  return <Page />;
}
