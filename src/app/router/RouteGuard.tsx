import React, { ReactNode } from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useAuth, UserRole } from "@/app/providers/AuthContext";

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

  // Show nothing (or a skeleton) while auth OR gate resolves
  if (isLoading || gateStatus === "loading") {
    return <>{fallback ?? <div className="min-h-screen" />}</>;
  }

  // Check gate status if not allowed
  if (gateStatus === "email_verify" || gateStatus === "two_factor") {
    if (location.pathname !== "/auth") {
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

  // Not logged in at all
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

  // Role check
  if (requiredRole && isAuthenticated) {
    const allowed = Array.isArray(requiredRole)
      ? requiredRole.includes(role as UserRole)
      : role === requiredRole ||
        (requiredRole === "employee" && role === "admin");

    if (!allowed) {
      return <Navigate to="/" replace />;
    }
  }

  return <>{children || <Outlet />}</>;
}
