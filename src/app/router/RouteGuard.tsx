"use client";

import React, { ReactNode, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, UserRole } from "@/app/providers/AuthContext";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { InlineLoader } from "@/shared/ui/loading";
import {
  gateBlocks,
  getProfileCompletionRedirect,
} from "@/features/auth/lib/authGate";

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

export const ADMIN_ONBOARDING_PATH = "/admin/onboarding";

export function RouteGuard({
  children,
  requiredRole,
  redirectTo,
  fallback,
}: RouteGuardProps) {
  const {
    isLoading,
    isAuthenticated,
    role,
    gateStatus: rawGateStatus,
    loadingMessage,
  } = useAuth();
  // The delivery-address step ("complete") is for shoppers only; staff and
  // the store owner skip it (otherwise /admin ↔ /complete-profile loops).
  const gateStatus =
    rawGateStatus === "complete" && (role === "admin" || role === "employee")
      ? "none"
      : rawGateStatus;
  const { settings, loading: settingsLoading } = useStoreSettings();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const redirectingRef = useRef<string | null>(null);

  const loadingText =
    loadingMessage || gateLoadingMessages[gateStatus] || "Loading...";

  const normalizedRequiredRoles: UserRole[] =
    requiredRole === undefined
      ? []
      : Array.isArray(requiredRole)
        ? requiredRole
        : [requiredRole];

  const isBlockingGate = gateBlocks(gateStatus);

  let redirectTarget: string | null = null;

  if (!isLoading && gateStatus !== "loading") {
    if (isBlockingGate && gateStatus !== "admin_verify") {
      if (gateStatus === "complete") {
        redirectTarget = getProfileCompletionRedirect(pathname, gateStatus);
      } else if (pathname !== "/auth") {
        redirectTarget =
          gateStatus === "error"
            ? `/auth?error=gate_failure&redirect=${encodeURIComponent(pathname)}`
            : `/auth?step=${gateStatus === "two_factor" ? "2fa" : "verify"}&redirect=${encodeURIComponent(pathname)}`;
      }
    } else if (
      gateStatus === "admin_verify" &&
      !pathname.startsWith("/admin/auth")
    ) {
      redirectTarget = isAuthenticated
        ? "/admin/auth"
        : `/auth?redirect=${encodeURIComponent(pathname)}`;
    } else if (!isAuthenticated) {
      const loginPath = redirectTo ?? "/auth";
      if (pathname !== loginPath) {
        redirectTarget = `${loginPath}?redirect=${encodeURIComponent(pathname)}`;
      }
    } else if (normalizedRequiredRoles.length > 0) {
      const allowed =
        role !== null &&
        normalizedRequiredRoles.some(
          (r) => role === r || (r === "employee" && role === "admin"),
        );

      if (!allowed) {
        redirectTarget = "/?unauthorized=true";
      }
    }
  }

  // A fresh store's owner must finish store onboarding before using the
  // rest of the admin console.
  const needsStoreOnboarding =
    !redirectTarget &&
    role === "admin" &&
    pathname.startsWith("/admin") &&
    pathname !== ADMIN_ONBOARDING_PATH &&
    !pathname.startsWith("/admin/auth");
  const waitingForSettings = needsStoreOnboarding && settingsLoading;
  if (
    needsStoreOnboarding &&
    !settingsLoading &&
    settings.store_onboarding_completed === false
  ) {
    redirectTarget = ADMIN_ONBOARDING_PATH;
  }

  useEffect(() => {
    if (redirectTarget && redirectingRef.current !== redirectTarget) {
      redirectingRef.current = redirectTarget;
      router.replace(redirectTarget);
    }
  }, [redirectTarget, router]);

  if (
    isLoading ||
    gateStatus === "loading" ||
    waitingForSettings ||
    redirectTarget
  ) {
    return (
      <>
        {fallback ?? (
          <div
            className="min-h-screen flex items-center justify-center"
            aria-live="polite"
          >
            <InlineLoader
              text={redirectTarget ? "Redirecting..." : loadingText}
            />
          </div>
        )}
      </>
    );
  }

  return <>{children}</>;
}
