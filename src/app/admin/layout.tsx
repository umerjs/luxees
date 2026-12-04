import type { Metadata } from "next";
import type { ReactNode } from "react";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Admin Console");

export default function AdminSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
