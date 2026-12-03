---
title: "Uninstall and privacy webhooks must still work after the shop's access token has expired"
author: Hasham
date: 2026-12-01
standing: true
id: l-09f7e77c
scope: repo
status: active
src: init-review
---

## Watch out
- An upstream Shopify library bug makes webhook auth fail when offline-token refresh fails, which is the normal state after uninstall. So the team added a fallback that checks the webhook signature on its own, plus a test that fails once upstream fixes the bug.
- In the code: The webhook wrapper falls back to independent HMAC verification only for app/uninstalled, customers/data_request, customers/redact and shop/redact. Keep the canary test. When it fails, upstream is fixed and the fallback can be removed.

_From PRs #29, #27 here, Oct 27._
