import type { Metadata } from "next";
import Page from "@/legacy-pages/Terms";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms & Conditions",
  description:
    "Review the LUXEES Terms & Conditions governing orders, payments, shipping, and use of our storefront.",
  path: "/terms",
});

export default function RoutePage() {
  return <Page />;
}
