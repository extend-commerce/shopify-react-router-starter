---
title: "No log exporter inside the app: Cloudflare ships console logs to any monitoring backend"
author: Hasham
date: 2026-12-01
standing: true
id: l-9086acee
scope: repo
status: active
src: init-sessions
---

## Tried and ruled out
- The LogTape OpenTelemetry sink sends nothing from a Worker out of the box: its exporter is dynamically imported and gets dropped from the bundle. It also makes one network call per log line. So the app logs to the console and Cloudflare Workers Logs forwards them to OTel backends.
- In the code: Keep logs on console.* with JSON lines when deployed. `observability.logs.enabled` is on in the wrangler staging/production configs. `@logtape/otel` is documented as a fallback only, not installed. The OTLP-from-Worker work was split into its own ticket.

_From past Claude sessions here, Sep 23._
