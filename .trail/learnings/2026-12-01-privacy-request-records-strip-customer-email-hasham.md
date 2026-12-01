---
title: Privacy request records strip customer email and phone
author: Hasham
date: 2026-12-01
standing: true
id: l-5063d298
scope: repo
status: active
src: init-review
touches:
  - docs/webhooks.md
---

## Decided
- Compliance payloads are stored for audit, so personal contact details are removed before saving. The app keeps no customer data, so customer data-request and redact topics are only acknowledged.
- In the code: Scrub customer email and phone from the payload before inserting into gdpr_request. customers/data_request and customers/redact are documented no-ops (see docs/webhooks.md).

_From PR #29 here, Oct 27._
