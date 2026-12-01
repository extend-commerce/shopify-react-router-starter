---
title: Customer account login tokens may name a bare hostname instead of a full web address
author: Hasham
date: 2026-12-01
standing: true
id: l-bcc71413
scope: repo
status: active
src: init-review
---

## Watch out
- Customer account session tokens whose destination was only a hostname failed URL parsing, which broke signed-in customer requests. The fix accepts both forms and adds regression tests.
- In the code: When reading the session-token `dest` in /api/* Hono auth, accept both `shop.myshopify.com` and `https://shop.myshopify.com`. Don't call `new URL(dest)` on it directly.

_From PR #44 here, Nov 12._
