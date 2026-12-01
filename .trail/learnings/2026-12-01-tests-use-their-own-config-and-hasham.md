---
title: "Tests use their own config and are kept out of the app's page routes"
author: Hasham
date: 2026-12-01
standing: true
id: l-02f666d4
scope: repo
status: active
src: init-review
touches:
  - vitest.config.ts
  - vite.config.ts
  - app/routes.ts
---

## Watch out
- Tests live next to the code they cover. Without extra setup, test files would be picked up as routes, and tests would load the Cloudflare and React Router build plugins.
- In the code: vitest.config.ts is separate from vite.config.ts. app/routes.ts passes `ignoredRouteFiles` to `flatRoutes()`; check with `react-router routes`. For test stubs, use `fromPartial()` from @total-typescript/shoehorn, not `as` casts.

_From PR #2 here, Oct 11._
