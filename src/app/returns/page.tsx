import type { Metadata } from "next";
import Page from "@/legacy-pages/Returns";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Returns & Exchanges Policy",
  description:
    "Learn how to request a return or exchange with LUXEES, including eligibility windows and refund processing.",
  path: "/returns",
});

export default function RoutePage() {
  return <Page />;
}
