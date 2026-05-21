import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
import {
  gateBlocks,
  gateRedirectPath,
  isOnAuthGateScreen,
} from "@/lib/authGate";
import { PageLoader } from "@/components/PageLoader";

export function AuthGateRoute() {
  const { session, isLoading: authLoading } = useAuth();
  const { gateStatus, isGateLoading } = useAuthGate();
  const location = useLocation();

  if (authLoading || isGateLoading || gateStatus === "loading") {
    return <PageLoader />;
  }

  if (!session) {
    return (
      <Navigate
        to={`/auth?redirect=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  if (gateBlocks(gateStatus)) {
    const redirect = gateRedirectPath(gateStatus);
    if (
      redirect &&
      !isOnAuthGateScreen(location.pathname, location.search, gateStatus)
    ) {
      return <Navigate to={redirect} replace />;
    }
  }

  return <Outlet />;
}
