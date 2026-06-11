export type AuthGateStatus =
  | "none"
  | "email_verify"
  | "two_factor"
  | "complete"
  | "admin_verify"
  | "loading"
  | "error";

const GATE_REDIRECT: Record<
  Exclude<AuthGateStatus, "none" | "loading" | "error">,
  string
> = {
  email_verify: "/auth?step=verify",
  two_factor: "/auth?step=2fa",
  complete: "/complete-profile",
  admin_verify: "/admin/auth",
};

export function gateBlocks(gate: AuthGateStatus): boolean {
  return gate !== "none" && gate !== "loading";
}

export function gateRedirectPath(gate: AuthGateStatus): string | null {
  if (gate === "none" || gate === "loading" || gate === "error") {
    return null;
  }
  return GATE_REDIRECT[gate] ?? "/auth";
}

/** True when the user is already on the gate screen (avoid redirect loops). */
export function isOnAuthGateScreen(
  pathname: string,
  search: string,
  gate: AuthGateStatus,
): boolean {
  if (gate === "complete") return pathname === "/complete-profile";
  if (gate === "admin_verify") return pathname.startsWith("/admin/auth");
  if (pathname !== "/auth") return false;
  const step = new URLSearchParams(search).get("step");
  if (gate === "two_factor") return step === "2fa";
  if (gate === "email_verify") return step === "verify";
  return false;
}

export function parseGateStatus(value: unknown): AuthGateStatus {
  if (
    value === "none" ||
    value === "email_verify" ||
    value === "two_factor" ||
    value === "complete" ||
    value === "admin_verify"
  ) {
    return value;
  }
  return "error";
}
