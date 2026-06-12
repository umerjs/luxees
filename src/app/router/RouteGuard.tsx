import React, { ReactNode, useRef } from "react";
import { Navigate, useLocation, Outlet } from "react-router-dom";
import { useAuth, UserRole } from "@/app/providers/AuthContext";
import { InlineLoader } from "@/shared/ui/loading";

interface RouteGuardProps {
  children?: ReactNode;
  requiredRole?: UserRole | UserRole[];
  redirectTo?: string;
  fallback?: ReactNode;
}

const gateLoadingMessages: Record<string, string> = {
  loading: "Checking authentication...",
  email_verify: "Email verification required...",
  two_factor: "Two-factor authentication pending...",
  admin_verify: "Admin access verification...",
  none: "Loading...",
};

export function RouteGuard({
  children,
  requiredRole,
  redirectTo,
  fallback,
}: RouteGuardProps) {
  const { isLoading, isAuthenticated, role, gateStatus, loadingMessage } = useAuth();
  const location = useLocation();
  const redirectingRef = useRef<string | null>(null);

  const loadingText = loadingMessage || gateLoadingMessages[gateStatus] || "Loading...";

  if (isLoading || gateStatus === "loading") {
    return (
      <>
        {fallback ?? (
          <div
            className="min-h-screen flex items-center justify-center"
            aria-live="polite"
          >
            <InlineLoader text={loadingText} />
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
      const targetPath =
        gateStatus === "error"
          ? `/auth?error=gate_failure&redirect=${encodeURIComponent(location.pathname)}`
          : `/auth?step=${gateStatus === "two_factor" ? "2fa" : "verify"}&redirect=${encodeURIComponent(location.pathname)}`;

      if (redirectingRef.current !== targetPath) {
        redirectingRef.current = targetPath;
        return (
          <Navigate
            to={targetPath}
            state={{ redirect: location.pathname }}
            replace
          />
        );
      }
    }
  }

  if (
    gateStatus === "admin_verify" &&
    !location.pathname.startsWith("/admin/auth")
  ) {
    const targetPath = isAuthenticated ? "/admin/auth" : "/auth";
    const key = `admin_verify_${targetPath}`;

    if (redirectingRef.current !== key) {
      redirectingRef.current = key;
      if (!isAuthenticated) {
        return <Navigate to="/auth" state={{ redirect: location.pathname }} replace />;
      }
      return <Navigate to={targetPath} replace />;
    }
  }

  if (!isAuthenticated) {
    const loginPath = redirectTo ?? "/auth";
    if (location.pathname !== loginPath) {
      if (redirectingRef.current !== loginPath) {
        redirectingRef.current = loginPath;
        return (
          <Navigate
            to={loginPath}
            state={{ redirect: location.pathname }}
            replace
          />
        );
      }
    }
  }

  if (normalizedRequiredRoles.length > 0 && isAuthenticated) {
    const allowed =
      role !== null &&
      normalizedRequiredRoles.some(
        (r) => role === r || (r === "employee" && role === "admin"),
      );

    if (!allowed) {
      if (redirectingRef.current !== "/?unauthorized=true") {
        redirectingRef.current = "/?unauthorized=true";
        return <Navigate to="/?unauthorized=true" replace />;
      }
    }
  }

  return <>{children || <Outlet />}</>;
}
