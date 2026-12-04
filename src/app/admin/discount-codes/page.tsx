import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AdminDiscountCodes";

export default function RoutePage() {
  return (
    <RouteGuard requiredRole="admin">
      <Page />
    </RouteGuard>
  );
}
