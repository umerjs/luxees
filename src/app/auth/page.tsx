import type { Metadata } from "next";
import Page from "@/legacy-pages/Auth";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Sign In");

export default function RoutePage() {
  return <Page />;
}
