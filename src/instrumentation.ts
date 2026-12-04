export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { validateServerEnv, assertServerEnv } = await import("../lib/env");

  try {
    assertServerEnv();
  } catch (error) {
    console.error(
      error instanceof Error ? error.message : "Environment validation failed.",
    );
    throw error;
  }

  if (process.env.NODE_ENV !== "production") {
    const issues = validateServerEnv();
    for (const issue of issues) {
      console.warn(`[env] ${issue.key} ${issue.message}`);
    }
  }
}
