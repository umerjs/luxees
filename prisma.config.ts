import "dotenv/config";
import { defineConfig } from "prisma/config";

// Migrations and introspection run against a direct (non-pooled) connection.
// Runtime queries use POSTGRES_PRISMA_URL / DATABASE_URL in lib/prisma.ts.
// Fallbacks allow `prisma generate` and `prisma validate` to run in CI/build without DB credentials.
const datasourceUrl =
  [
    process.env.DIRECT_URL,
    process.env.PRISMA_MIGRATE_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL,
  ]
    .map((value) => value?.trim())
    .find((value) => Boolean(value)) ??
  "postgresql://postgres:postgres@localhost:5432/postgres";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "bun run prisma/seed.ts",
  },
  datasource: {
    url: datasourceUrl,
  },
});
