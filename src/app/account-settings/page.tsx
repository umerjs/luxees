import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AccountSettings";

export default function RoutePage() {
  return (
    <RouteGuard>
      <Page />
    </RouteGuard>
  );
}
