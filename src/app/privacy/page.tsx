import type { Metadata } from "next";
import Page from "@/legacy-pages/PrivacyPolicy";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "Read how LUXEES collects, uses, and protects your personal and order information.",
  path: "/privacy",
});

export default function RoutePage() {
  return <Page />;
}
