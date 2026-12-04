import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AdminReviews";

export default function RoutePage() {
  return (
    <RouteGuard requiredRole="admin">
      <Page />
    </RouteGuard>
  );
}
