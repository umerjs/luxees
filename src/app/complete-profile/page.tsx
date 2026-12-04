import { RouteGuard } from "@/app/router/RouteGuard";
import Page from "@/legacy-pages/AddressOnboarding";

export default function RoutePage() {
  return (
    <RouteGuard>
      <Page />
    </RouteGuard>
  );
}
