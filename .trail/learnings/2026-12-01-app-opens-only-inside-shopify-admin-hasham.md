---
title: "App opens only inside Shopify admin, so the manual login page was removed"
author: Hasham
date: 2026-12-01
standing: true
id: l-491fb1fa
scope: repo
status: active
src: init-sessions
touches:
  - app/shopify.server.ts
  - shopify.app.toml
---

## Decided
- In the current Shopify React Router library, authentication never redirects to the login route. So the login route and the marketing page went away. The home page now says to open the app from the admin and redirects to the app when Shopify context is present.
- In the code: No auth.login route or `login` export in app/shopify.server.ts. The `/` loader redirects to /app on `?shop=` or a `Bearer` header (fixed target, /app still verifies via authenticate.admin). Otherwise it shows a static Polaris page with no link. Tailwind was removed with it. Keep the unused `redirect_urls` in shopify.app.toml.

_From past Claude sessions here, Sep 25._
