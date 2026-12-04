const REQUIRED_SERVER_ENV = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

const DATABASE_ENV = ["POSTGRES_PRISMA_URL", "DATABASE_URL"] as const;

export interface EnvIssue {
  key: string;
  message: string;
}

function isSet(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Validates the environment required to run the application in production.
 * Returns a list of issues instead of throwing so instrumentation can log them
 * all at once.
 */
export function validateServerEnv(): EnvIssue[] {
  const issues: EnvIssue[] = [];

  for (const key of REQUIRED_SERVER_ENV) {
    if (!isSet(process.env[key])) {
      issues.push({ key, message: "is required" });
    }
  }

  if (!DATABASE_ENV.some((key) => isSet(process.env[key]))) {
    issues.push({
      key: "POSTGRES_PRISMA_URL",
      message: "or DATABASE_URL is required",
    });
  }

  if (isSet(process.env.POSTGRES_PRISMA_URL)) {
    const url = process.env.POSTGRES_PRISMA_URL as string;
    if (!/^postgres(ql)?:\/\//.test(url)) {
      issues.push({
        key: "POSTGRES_PRISMA_URL",
        message: "must be a PostgreSQL connection string",
      });
    }
  }

  if (!isSet(process.env.DIRECT_URL)) {
    issues.push({
      key: "DIRECT_URL",
      message:
        "is required for Prisma Migrate (direct, non-pooled connection)",
    });
  }

  return issues;
}

/**
 * Throws when the production environment is incomplete. Build-time execution is
 * skipped so `next build` can run without database credentials.
 */
export function assertServerEnv(): void {
  if (process.env.NODE_ENV !== "production") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  if (process.env.SKIP_ENV_VALIDATION === "true") return;

  const issues = validateServerEnv();
  if (issues.length === 0) return;

  const details = issues
    .map((issue) => `  - ${issue.key} ${issue.message}`)
    .join("\n");

  throw new Error(
    `Missing or invalid environment variables:\n${details}\n` +
      "Set them in your deployment environment before starting the app.",
  );
}
