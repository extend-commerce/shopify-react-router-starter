---
title: Keep the shop record on uninstall and only delete its login sessions
author: Hasham
date: 2026-12-01
standing: true
id: l-0ad13bdc
scope: repo
status: active
src: init-review
---

## Decided
- Merchant metadata lives apart from sessions. On uninstall the row stays and the uninstall time is updated, and a reinstall moves the install time forward. Uninstall events that arrive out of order are ignored.
- In the code: `shop` table (migration 0001). app/uninstalled sets `uninstalledAt` and deletes sessions. A SQL guard drops stale events. Admin auth creates or reinstalls the row from an Admin GraphQL snapshot. shop/update only refreshes installed shops.

_From PRs #29, #27 here, Oct 27._
