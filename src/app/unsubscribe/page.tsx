import type { Metadata } from "next";
import Page from "@/legacy-pages/Unsubscribe";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Unsubscribe");

export default function RoutePage() {
  return <Page />;
}
