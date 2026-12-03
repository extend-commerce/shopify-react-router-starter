---
title: "Each teammate develops against their own Shopify dev app, and onboarding runs through one setup wizard"
author: Hasham
date: 2026-12-01
branch: feat/ai-tooling-setup
cost: { minutes: 4, tokens: 76694 }
id: l-0be90b9e
scope: repo
status: active
src: agent
touches:
  - docs/getting-started.md
  - docs/deployment.md
---

## Decided
- Every teammate links their own dev app for local work rather than sharing one, so `pnpm dev` never overwrites someone else's tunnel URLs. That app's config stays gitignored.
- Featurebase is optional for local dev (blank values are fine). The deployed Workers still require it.
- Onboarding is one wizard with two modes: joining an existing project (local only), or a new project from this template (Shopify staging and production apps, Cloudflare D1 and Worker secrets, GitHub environments and branch protection, then local).
- CI's Shopify token comes from each app's Dev Dashboard: Settings → Security → Add service account → App development role, pick the app, set an expiry. Deploys fail once it expires.

## Watch out
- The wizard rewrites the project slug, the workers.dev subdomain, client ids and D1 ids across committed config. A new place that hard-codes the app URL or Worker name must be added to its file list, or a new project keeps pointing at the template's Workers.
- It must run on macOS's bash 3.2: no `${var^}`, and guard empty-array expansions under `set -u`.

In the code: scripts/setup.sh (CONFIG_FILES list, stage_* functions); linked from docs/getting-started.md and docs/deployment.md.
