---
title: "Coding rules are guidance for agents, split by when they are needed"
author: Hasham
date: 2026-12-09
branch: feat/coding-guidelines
cost: { minutes: 2, tokens: 102029 }
id: l-1c4ba8ba
scope: repo
status: active
replaces: l-a424db22
src: agent
touches:
  - docs/coding-guidelines.md
  - AGENTS.md
---

## Decided
- The coding rules live in docs/coding-guidelines.md, which every code change reads. Rules for admin screens and merchant copy live in docs/ui-guidelines.md, read only for UI work. Candidate lint rules live in docs/proposed-lint-rules.md, for the team deciding what to enforce, not for agents writing code.
- AGENTS.md points at both guides. Without that line agents never found them.
- Only checks already on (lint, typecheck, format, CI) are marked enforced. Every other rule is advisory, and the guide ends with a review of the diff against every advisory rule as part of being done.
- Function size has no line limit. It is judged by three tests: one job, extract when a block needs a comment or nests past two levels, keep pure logic out of I/O code.
- A new lint rule is only adopted when Hasham says so.
- Rules are written as the behaviour to follow, with a prohibition kept only beside its positive form.

## Tried and ruled out
- A hard 30-line function limit and a ban on raw HTML elements. Both rejected as too strict for a team still learning, and as fences against manual work.
- One guide holding UI rules and lint candidates too: every code task paid to read material only UI work or the lint decision needs.

In the code: docs/coding-guidelines.md, docs/ui-guidelines.md, docs/proposed-lint-rules.md, AGENTS.md. .oxlintrc.json stays as is.
