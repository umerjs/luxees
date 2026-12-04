import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AdminBlog";

export default function RoutePage() {
  return (
    <RouteGuard requiredRole="admin">
      <Page />
    </RouteGuard>
  );
}
