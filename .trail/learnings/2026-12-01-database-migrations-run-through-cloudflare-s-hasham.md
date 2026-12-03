---
title: "Database migrations run through Cloudflare's tool, because the ORM's migrate command can't reach D1"
author: Hasham
date: 2026-12-01
standing: true
id: l-925f249d
scope: repo
status: active
src: init-sessions
touches:
  - shopify.web.toml
  - drizzle.config.ts
---

## Watch out
- The dev command chained the ORM's migrate before starting the app. It failed straight away, so the app never started and the local database never got its tables.
- In the code: Use `wrangler d1 migrations apply` (local in the shopify.web.toml dev command, remote via the per-environment migrate scripts). drizzle-kit is only for `generate`; drizzle.config.ts points Studio (`pnpm run db:studio`, needs @libsql/client) at the local .wrangler D1 file.

_From past Claude sessions here, Sep 23._
