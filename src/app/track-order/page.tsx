import type { Metadata } from "next";
import Page from "@/legacy-pages/TrackOrder";
import { buildPageMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Track Your Order",
  description:
    "Check the real-time dispatch and delivery status of your LUXEES order.",
  path: "/track-order",
});

export default function RoutePage() {
  return <Page />;
}
