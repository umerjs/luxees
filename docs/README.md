# Docs Index

This folder contains operational documentation for this repository.

Use this page first to know **which doc to read and when**.

## Read Order

- Start here: read root `README.md`
- New contributor setup: read `DEVELOPMENTxDEPLOMENT.md`
- Working on auth (Google/Supabase): read `AUTH_QUICKSTART.md` then `google-auth-setup.md`
- Working on product admin CSV workflows: read `CSV_IMPORT_GUIDE.md`
- Working on review moderation operations: read `REVIEW_MODERATION_GUIDE.md`
- Needing deep system internals: read `ARCHITECTURE.md`

## Document Map

- `AUTH_QUICKSTART.md`
  - **When to read**: you need Google login live quickly
  - **Time**: 2-5 minutes
  - **Output**: minimal steps and exact values checklist

- `google-auth-setup.md`
  - **When to read**: full production OAuth setup, validation, and troubleshooting
  - **Time**: 10-20 minutes
  - **Output**: complete Google + Supabase configuration and test matrix

- `DEVELOPMENTxDEPLOMENT.md`
  - **When to read**: local setup, build, edge functions, deployment process
  - **Time**: 10-15 minutes
  - **Output**: environment and deploy confidence

- `ARCHITECTURE.md`
  - **When to read**: planning refactors, adding features, understanding boundaries
  - **Time**: 20-40 minutes
  - **Output**: architecture and subsystem context

- `CSV_IMPORT_GUIDE.md`
  - **When to read**: importing/exporting products in admin
  - **Time**: 5-10 minutes
  - **Output**: correct CSV format and troubleshooting

- `REVIEW_MODERATION_GUIDE.md`
  - **When to read**: operating the admin review moderation workflow
  - **Time**: 5-10 minutes
  - **Output**: moderation process and best practices

- `LUXURY_UI_QUICK_REFERENCE.md`
  - **When to read**: implementing or refactoring frontend UI components
  - **Time**: 5-10 minutes
  - **Output**: correct design tokens, component classes, and structural patterns

## Notes

- Historical milestone/progress docs have been removed to keep this folder task-oriented.
- Root `README.md` is the product/project overview; this `docs/README.md` is the operational index.
- Environment ownership:
  - Frontend `VITE_*` values live in Vercel env variables.
  - Edge Function server secrets live in Supabase secrets.
