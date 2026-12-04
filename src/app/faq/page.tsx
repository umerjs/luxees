import type { Metadata } from "next";
import Page from "@/legacy-pages/FAQ";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Frequently Asked Questions",
  description:
    "Find answers about LUXEES orders, Cash on Delivery, shipping timelines, sizing, and returns.",
  path: "/faq",
});

export default function RoutePage() {
  return <Page />;
}
