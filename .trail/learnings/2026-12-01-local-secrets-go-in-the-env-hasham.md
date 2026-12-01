---
title: Local secrets go in the env file only
author: Hasham
date: 2026-12-01
standing: true
id: l-534f3360
scope: repo
status: active
src: init-sessions
touches:
  - vite.config.ts
  - docs/environment-variables.md
---

## Watch out
- The app wouldn't load in the store admin because placeholder values in `.dev.vars` overrode the real API key and tunnel URL from the Shopify CLI. The fix passes the whole dev process environment through to the Worker.
- In the code: Never create `.dev.vars`: it beats both process env and config vars in @cloudflare/vite-plugin. Local vars live in `.env`/`.env.local`. Passthrough is via `CLOUDFLARE_INCLUDE_PROCESS_ENV` in vite.config.ts; see docs/environment-variables.md. Staging/prod plain values go in the `vars` of wrangler.staging.jsonc/wrangler.production.jsonc; secrets via `wrangler secret put`.

_From past Claude sessions here, Sep 23._
