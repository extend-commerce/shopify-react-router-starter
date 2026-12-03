---
title: Alchemy stays beside Wrangler until a stage is deliberately adopted
author: Hasham
date: 2026-12-03
branch: poc/alchemy
id: l-3a684f98
scope: repo
status: active
src: agent
touches:
  - drizzle.config.ts
  - package.json
  - pnpm-lock.yaml
  - pnpm-workspace.yaml
  - vite.config.ts
---

## Decided
- The Alchemy proof of concept does not replace Wrangler, CI, or `pnpm dev`. Shopify CLI local dev still needs the official Cloudflare Vite plugin, and `alchemy dev` binds real Cloudflare resources rather than the local Miniflare D1.
- Only `--stage staging` and `--stage prod` use the existing Worker and D1 names. Every other stage gets generated names, so a personal deploy cannot land on those databases.

## Tried and ruled out
- Pointing CI at Alchemy now. Alchemy 2 is still beta, and the first deploy that applies `./drizzle` copies Wrangler's migration history into `__alchemy_migrations` in one direction. After that, `wrangler d1 migrations apply` can re-run a migration Wrangler thinks is new.

## Watch out
- Staging and production databases are protected, so a plan that would replace or delete them fails. Protection does not stop that one-way history copy. Do not deploy those stages just to see the plan apply.
- In the code: `alchemy.run.ts` is the opt-in stack. `vite.config.ts` drops `@cloudflare/vite-plugin` only when `ALCHEMY_CLOUDFLARE_VITE_INJECTED` is `1`. `pnpm dev`, the wrangler files, and the deploy workflows are unchanged.
