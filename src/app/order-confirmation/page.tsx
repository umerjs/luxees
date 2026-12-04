import type { Metadata } from "next";
import Page from "@/legacy-pages/OrderConfirmationPage";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Order Confirmation");

export default function RoutePage() {
  return <Page />;
}
