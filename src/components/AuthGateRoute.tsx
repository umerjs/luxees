import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthGate } from "@/contexts/AuthGateContext";
import {
  gateBlocks,
  gateRedirectPath,
  isOnAuthGateScreen,
} from "@/lib/authGate";
import { PageLoader } from "@/components/PageLoader";

const AUTH_GATE_PASSED_KEY = "auth_gate_passed";

function isAuthPath(path: string): boolean {
  return path.startsWith("/auth") || path.startsWith("/admin/auth");
}

export function AuthGateRoute() {
  const { session, isLoading: authLoading } = useAuth();
  const { gateStatus, isGateLoading } = useAuthGate();
  const location = useLocation();

  if (authLoading || isGateLoading || gateStatus === "loading") {
    return <PageLoader />;
  }

  if (!session) {
    const target = `/auth?redirect=${encodeURIComponent(location.pathname)}`;
    return <Navigate to={target} replace />;
  }

  const gatePassed = sessionStorage.getItem(AUTH_GATE_PASSED_KEY) === "true";
  if (gatePassed) {
    return <Outlet />;
  }

  if (gateBlocks(gateStatus)) {
    const redirect = gateRedirectPath(gateStatus);
    if (
      redirect &&
      !isOnAuthGateScreen(location.pathname, location.search, gateStatus)
    ) {
      const currentPath = location.pathname + location.search;
      const finalRedirect = isAuthPath(currentPath)
        ? redirect
        : `${redirect}&redirect=${encodeURIComponent(location.pathname)}`;
      return <Navigate to={finalRedirect} replace />;
    }
  }

  return <Outlet />;
}
