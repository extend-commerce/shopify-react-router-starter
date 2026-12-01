---
title: Shop data deletion only runs for uninstalled shops and stays pending on failure so Shopify retries
author: Hasham
date: 2026-12-01
standing: true
id: l-3c869a5d
scope: repo
status: active
src: init-review
---

## Decided
- The shop/redact handler must not wipe a shop that reinstalled in the meantime. If deletion fails, the request is left pending rather than marked done, so Shopify's retry finishes the job. Request records are kept as an audit trail.
- In the code: `gdpr_request` table (migration 0002). Record the request before acting. Duplicates are no-ops and pending requests resume on retry. shop/redact deletes sessions and the shop only if it is uninstalled or missing, with a reinstall guard. Never delete gdpr_request rows.

_From PRs #29, #27 here, Oct 27._
