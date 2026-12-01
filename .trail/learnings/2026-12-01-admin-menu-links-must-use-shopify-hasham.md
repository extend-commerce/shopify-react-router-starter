---
title: "Admin menu links must use Shopify's own nav components, or merchants lose their session"
author: Hasham
date: 2026-12-01
standing: true
id: l-bfd18430
scope: repo
status: active
src: init-sessions
touches:
  - app/routes/app.tsx
  - app/app-bridge.d.ts
---

## Watch out
- Swapping in a legacy menu with plain links caused full page reloads. Those reloads dropped the shop and token parameters, so navigation failed now and then and sent users to login. Moving to the official template's setup fixed the dev flakiness.
- In the code: In app/routes/app.tsx use `<s-app-nav>` + `<s-link>` (keep `rel="home"` on /app, with `@ts-expect-error` since polaris-types doesn't type it). Don't use `<ui-nav-menu>` or plain `<a href>` for in-app navigation. app/app-bridge.d.ts bridges global JSX types to React 19's `React.JSX`.

_From past Claude sessions here, Sep 25._
