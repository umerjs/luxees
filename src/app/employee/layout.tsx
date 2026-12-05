import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RouteGuard } from "@/app/router/RouteGuard";
import EmployeeLayout from "@/app/layouts/EmployeeLayout";
import { buildNoIndexMetadata } from "../../../lib/seo/metadata";

export const metadata: Metadata = buildNoIndexMetadata("Employee Workspace");

export default function EmployeeSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RouteGuard requiredRole="employee">
      <EmployeeLayout>{children}</EmployeeLayout>
    </RouteGuard>
  );
}
