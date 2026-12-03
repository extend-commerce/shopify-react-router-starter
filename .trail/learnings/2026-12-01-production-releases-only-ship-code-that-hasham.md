---
title: "Production releases only ship code that already deployed to staging, after manual approval"
author: Hasham
date: 2026-12-01
standing: true
id: l-9b3c9412
scope: repo
status: active
src: init-review
---

## Decided
- The team set a fixed branch flow: feature branches go into dev, which deploys to a separate staging app. Only dev can merge into main, under a version-titled release PR, and the production deploy needs a successful staging deploy of the same commit plus approval.
- In the code: Branches must be named feat/*, fix/* or refactor/* and target dev. To release, open a dev→main PR titled `release: vX.Y.Z`. deploy-production.yml checks the tag is unused, waits for the staging deploy and `production` environment approval, migrates D1, deploys, runs shopify app deploy, then tags. @shopify/cli is pinned for CI.

_From PR #15 here, Oct 14._
