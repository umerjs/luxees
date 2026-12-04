import type { Metadata } from "next";
import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/OrderHistory";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("My Orders");

export default function RoutePage() {
  return (
    <RouteGuard>
      <Page />
    </RouteGuard>
  );
}
