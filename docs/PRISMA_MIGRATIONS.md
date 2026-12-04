# Prisma migrations & production setup

Prisma is the only ORM. Supabase is used for Auth, Storage and Realtime only;
all application data access goes through Prisma.

## Connection URLs

| Variable                                  | Used by                        | Notes                                       |
| ----------------------------------------- | ------------------------------ | ------------------------------------------- |
| `POSTGRES_PRISMA_URL` (or `DATABASE_URL`) | Application runtime            | Pooled connection (Supabase pooler).        |
| `DIRECT_URL` (or `PRISMA_MIGRATE_URL`)    | Prisma Migrate / introspection | Direct, non-pooled connection on port 5432. |
| `DATABASE_READ_URLS`                      | Optional read replicas         | Comma-separated pooled URLs.                |
| `DATABASE_SHARD_URLS`                     | Optional logical shards        | Comma-separated pooled URLs.                |

`prisma.config.ts` resolves migrations with
`DIRECT_URL` → `PRISMA_MIGRATE_URL` → `POSTGRES_PRISMA_URL` → `DATABASE_URL`.

## Database roles

Create dedicated, least-privilege roles once per database:

```sql
-- Runtime role: data access only, RLS is enforced in the app layer today.
CREATE ROLE prisma_app LOGIN PASSWORD '<strong-password>' BYPASSRLS;

-- Migration role: owns the schema and may run DDL.
CREATE ROLE prisma_migrate LOGIN PASSWORD '<strong-password>' BYPASSRLS CREATEDB;

GRANT USAGE ON SCHEMA public TO prisma_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO prisma_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO prisma_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO prisma_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO prisma_app;

GRANT ALL PRIVILEGES ON SCHEMA public TO prisma_migrate;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO prisma_migrate;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO prisma_migrate;
```

Then point `POSTGRES_PRISMA_URL` at `prisma_app` and `DIRECT_URL` at
`prisma_migrate`. Migrations require table ownership, so transfer existing
objects to `prisma_migrate` when adopting an existing database:

```sql
REASSIGN OWNED BY postgres TO prisma_migrate; -- only on a dedicated database
```

## Baseline

`prisma/migrations/20261204000000_baseline` is the baseline generated from the
existing Supabase schema. It is already marked applied on the linked database:

```bash
npx prisma migrate resolve --applied 20261204000000_baseline
npx prisma migrate status
```

## Everyday workflow

```bash
# After editing prisma/schema.prisma
npx prisma migrate dev --name <change_name>   # local development only

# Validate the client and the schema
npx prisma validate
npx prisma generate

# Deploy pending migrations (CI / production)
npx prisma migrate deploy
npx prisma migrate status
```

Never run `migrate dev` or `db push` against production.

## Deployment

- Vercel runs `npm run vercel-build`, which generates the client, applies
  pending migrations with `prisma migrate deploy`, then builds Next.js.
- `DIRECT_URL` must be available in the build environment for migrations.
- `POSTGRES_PRISMA_URL` must be available at runtime.
- If migrations are run by a separate job, set the Vercel build command to
  `npm run build` instead.

## Environment validation

`lib/env.ts` validates required variables in production at server start
(`src/instrumentation.ts`). Set `SKIP_ENV_VALIDATION=true` only for builds that
intentionally run without a database.
