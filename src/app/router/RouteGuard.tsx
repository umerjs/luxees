import React, { ReactNode } from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useAuth, UserRole } from "@/app/providers/AuthContext";
import { InlineLoader } from "@/shared/ui/loading";

interface RouteGuardProps {
  children?: ReactNode;
  requiredRole?: UserRole | UserRole[];
  redirectTo?: string;
  fallback?: ReactNode;
}

export function RouteGuard({
  children,
  requiredRole,
  redirectTo,
  fallback,
}: RouteGuardProps) {
  const { isLoading, isAuthenticated, role, gateStatus } = useAuth();
  const location = useLocation();

  if (isLoading || gateStatus === "loading") {
    return (
      <>
        {fallback ?? (
          <div
            className="min-h-screen flex items-center justify-center"
            aria-live="polite"
          >
            <InlineLoader text="Loading..." />
          </div>
        )}
      </>
    );
  }

  const normalizedRequiredRoles: UserRole[] =
    requiredRole === undefined
      ? []
      : Array.isArray(requiredRole)
        ? requiredRole
        : [requiredRole];

  const isBlockingGate =
    gateStatus === "email_verify" ||
    gateStatus === "two_factor" ||
    gateStatus === "error" ||
    gateStatus === "admin_verify";

  if (isBlockingGate && gateStatus !== "admin_verify") {
    if (location.pathname !== "/auth") {
      if (gateStatus === "error") {
        return (
          <Navigate
            to={`/auth?error=gate_failure&redirect=${encodeURIComponent(location.pathname)}`}
            state={{ redirect: location.pathname }}
            replace
          />
        );
      }
      const step = gateStatus === "two_factor" ? "2fa" : "verify";
      return (
        <Navigate
          to={`/auth?step=${step}&redirect=${encodeURIComponent(location.pathname)}`}
          state={{ redirect: location.pathname }}
          replace
        />
      );
    }
  }

  if (
    gateStatus === "admin_verify" &&
    !location.pathname.startsWith("/admin/auth")
  ) {
    if (!isAuthenticated) {
      return <Navigate to="/auth" state={{ redirect: location.pathname }} replace />;
    }
    return <Navigate to="/admin/auth" replace />;
  }

  if (!isAuthenticated) {
    const loginPath = redirectTo ?? "/auth";
    if (location.pathname !== loginPath) {
      return (
        <Navigate
          to={loginPath}
          state={{ redirect: location.pathname }}
          replace
        />
      );
    }
  }

  if (normalizedRequiredRoles.length > 0 && isAuthenticated) {
    const allowed =
      role !== null &&
      normalizedRequiredRoles.some(
        (r) => role === r || (r === "employee" && role === "admin"),
      );

    if (!allowed) {
      return <Navigate to="/?unauthorized=true" replace />;
    }
  }

  return <>{children || <Outlet />}</>;
}
