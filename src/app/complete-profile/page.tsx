import type { Metadata } from "next";
import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AddressOnboarding";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Complete Profile");

export default function RoutePage() {
  return (
    <RouteGuard>
      <Page />
    </RouteGuard>
  );
}
