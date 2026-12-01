---
title: "React Router 8 is not a drop-in upgrade, and newer 7.x releases break form submissions"
author: Hasham
date: 2026-12-01
standing: true
id: l-d2bae75b
scope: repo
status: active
src: init-sessions
touches:
  - workers/app.ts
---

## Watch out
- An uncommitted bump to 8.4.0 failed to build: it needs Vite 7, Node 22.22+ and a new load-context shape, and Shopify's library only supports 7.x. The official template pins 7.18.2 because later 7.x releases make every action return 400 under shopify app dev.
- In the code: Stay on react-router 7 (template pins 7.18.2, template issue #279) until the separate Vite 7 / React Router 8 ticket lands. That ticket needs: Vite 7 (remove the Vite 6 overrides), drop `v8_viteEnvironmentApi`, Node >=22.22, and `RouterContextProvider` in workers/app.ts.

_From past Claude sessions here, Sep 25._
