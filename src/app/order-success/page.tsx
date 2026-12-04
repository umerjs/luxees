import type { Metadata } from "next";
import Page from "@/legacy-pages/OrderSuccess";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Order Placed");

export default function RoutePage() {
  return <Page />;
}
