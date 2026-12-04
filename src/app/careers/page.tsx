import type { Metadata } from "next";
import Page from "@/legacy-pages/Careers";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Careers — Join LUXEES",
  description:
    "Explore open roles across design, merchandising, engineering, and retail operations at LUXEES.",
  path: "/careers",
});

export default function RoutePage() {
  return <Page />;
}
