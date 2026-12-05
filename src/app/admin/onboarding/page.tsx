import { RouteGuard } from "@/app/router/RouteGuard";
import { StoreOnboardingWizard } from "@/features/admin/components/onboarding/StoreOnboardingWizard";

export default function RoutePage() {
  return (
    <RouteGuard requiredRole="admin">
      <StoreOnboardingWizard />
    </RouteGuard>
  );
}
