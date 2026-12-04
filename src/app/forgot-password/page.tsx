import type { Metadata } from "next";
import Page from "@/legacy-pages/ForgotPassword";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Reset Password");

export default function RoutePage() {
  return <Page />;
}
