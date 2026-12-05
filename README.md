# Luxees

Luxees is a Next.js storefront with customer, employee, and admin experiences. It uses Supabase for authentication and Edge Functions, Prisma for server-side database access, and Tailwind CSS for styling.

## Quick start

Requirements: Node.js 20.9 or newer and Bun 1.4+ (the test script uses Bun).

```powershell
Copy-Item .env.example .env
bun install
bun run dev
```

Configure the required values in `.env` before using authenticated or database-backed features. Never commit `.env` or production credentials.

## Useful commands

```bash
bun run lint
bun run typecheck
bun run test
bun run build
```

The dev server listens on port 5000. For setup, deployment, and platform details, see [Development & Deployment](docs/DEVELOPMENT_AND_DEPLOYMENT.md) and the [documentation guide](docs/README.md).
