import type { Metadata } from "next";
import Page from "@/legacy-pages/Contact";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us — Customer Care",
  description:
    "Reach out to LUXEES customer care for styling advice, order support, or brand inquiries.",
  path: "/contact",
});

export default function RoutePage() {
  return <Page />;
}
