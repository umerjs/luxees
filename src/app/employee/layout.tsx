import type { ReactNode } from "react";
import { RouteGuard } from "@/app/router/RouteGuard";
import EmployeeLayout from "@/app/layouts/EmployeeLayout";

export default function EmployeeSectionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <RouteGuard>
      <EmployeeLayout>{children}</EmployeeLayout>
    </RouteGuard>
  );
}
