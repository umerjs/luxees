import type { Metadata } from "next";
import Page from "@/legacy-pages/ShippingInfo";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Shipping Information & Delivery Times",
  description:
    "Review LUXEES shipping rates, delivery estimates, and dispatch policies across Pakistan.",
  path: "/shipping",
});

export default function RoutePage() {
  return <Page />;
}
