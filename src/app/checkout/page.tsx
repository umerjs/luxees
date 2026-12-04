import type { Metadata } from "next";
import Page from "@/legacy-pages/CheckoutPage";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Checkout");

export default function RoutePage() {
  return <Page />;
}
