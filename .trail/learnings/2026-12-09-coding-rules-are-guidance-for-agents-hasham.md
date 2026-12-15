---
title: "Coding rules are guidance for agents, not new lint rules"
author: Hasham
date: 2026-12-09
branch: feat/coding-guidelines
cost: { minutes: 1, tokens: 1750 }
id: l-a424db22
scope: repo
status: active
src: agent
touches:
  - docs/coding-guidelines.md
---

## Decided
- The team's coding rules live in one guide for agents, docs/coding-guidelines.md. Only checks already on (lint, typecheck, format, CI) are marked enforced. Every other rule is advisory, so people can still work by hand without new lint fences.
- Function size has no line limit. It is judged by three tests: one job, extract when a block needs a comment or nests past two levels, keep pure logic out of I/O code.
- A new lint rule is only adopted when Hasham says so. Candidates are written down with what they would flag.

## Tried and ruled out
- A hard 30-line function limit and a ban on raw HTML elements. Both rejected as too strict for a team still learning, and as fences against manual work.

In the code: docs/coding-guidelines.md, section "Proposed enforcement"; .oxlintrc.json stays as is.
