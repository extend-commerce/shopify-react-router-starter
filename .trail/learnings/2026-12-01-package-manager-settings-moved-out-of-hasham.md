---
title: Package manager settings moved out of the old config file
author: Hasham
date: 2026-12-01
standing: true
id: l-fb75e34c
scope: repo
status: active
src: init-sessions
touches:
  - pnpm-workspace.yaml
---

## Decided
- Auto-installing peers pulled in Prisma and Postgres drivers that Drizzle lists as peers, even though the app only uses D1. Prisma's install script then failed pnpm 12's build approval, which is why its builds had been allowed. pnpm 12 also ignores its own settings in .npmrc.
- In the code: pnpm settings live in pnpm-workspace.yaml (`autoInstallPeers: false`, engineStrict; allowBuilds only @parcel/watcher, esbuild, workerd; core-js denied). .npmrc keeps only the registry line. If Prisma reappears, reinstall from a clean node_modules.

_From past Claude sessions here, Sep 25._
