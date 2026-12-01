---
title: Winston logging was dropped because it breaks the local dev server
author: Hasham
date: 2026-12-01
standing: true
id: l-e4e66bcb
scope: repo
status: active
src: init-sessions
touches:
  - workers/app.ts
---

## Tried and ruled out
- Winston was removed in the Workers migration. Later the team asked whether the network transport would let them keep it. Testing showed that just importing winston crashes the Vite dev module runner, which `pnpm dev` also uses, whatever the transport. It does work in production builds.
- In the code: Don't re-add winston. The logger is LogTape behind the app/lib/logger facade, configured once in workers/app.ts. `pnpm dev` → shopify app dev → react-router dev uses the same Vite module runner that crashed.

_From past Claude sessions here, Sep 23._
