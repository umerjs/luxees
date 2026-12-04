import type { Metadata } from "next";
import Page from "@/legacy-pages/Cart";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Shopping Bag");

export default function RoutePage() {
  return <Page />;
}
