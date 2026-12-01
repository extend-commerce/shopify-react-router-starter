---
title: "Each teammate develops against their own Shopify dev app, and onboarding runs through one setup wizard"
author: Hasham
date: 2026-12-01
branch: feat/ai-tooling-setup
cost: { minutes: 1, tokens: 17769 }
id: l-b2d2345a
scope: repo
status: active
replaces: l-0be90b9e
src: agent
touches:
  - docs/getting-started.md
  - docs/deployment.md
---

## Decided
- Every teammate links their own dev app for local work rather than sharing one, so `pnpm dev` never overwrites someone else's tunnel URLs. That app's config stays gitignored.
- Featurebase is optional for local dev (blank values are fine). The deployed Workers still require it.
- Onboarding is one wizard with two modes: joining an existing project (local only), or a new project from this template (Shopify staging and production apps, Cloudflare D1 and Worker secrets, GitHub environments and branch protection, then local).
- App credentials come from the Shopify CLI, not by copying from the Dev Dashboard. The CLI creates or picks the app, and `shopify app env pull` fetches its client id and secret. Pasting from the dashboard is only the fallback.
- CI's Shopify token comes from each app's Dev Dashboard: Settings → Security → Add service account → App development role, pick the app, set an expiry. Deploys fail once it expires.

## Watch out
- Never link a deployed app straight into the committed app config: linking overwrites the file with the app's remote config and drops the webhooks. The wizard links into a throwaway gitignored config, reads the id, deletes it and switches the CLI's active config back.
- The wizard rewrites the project slug, the workers.dev subdomain, client ids and D1 ids across committed config. A new place that hard-codes the app URL or Worker name must be added to its file list, or a new project keeps pointing at the template's Workers.
- It must run on macOS's bash 3.2: no `${var^}`, and guard empty-array expansions under `set -u`.

In the code: scripts/setup.sh (shopify_app, CONFIG_FILES, stage_* functions); linked from docs/getting-started.md and docs/deployment.md.
