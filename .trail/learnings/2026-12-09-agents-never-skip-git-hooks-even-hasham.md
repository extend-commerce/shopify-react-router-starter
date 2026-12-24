---
title: "Agents never skip git hooks, even when the user asks"
author: Hasham
date: 2026-12-09
branch: feat/coding-guidelines
id: l-c6491e65
scope: repo
status: active
src: agent
touches:
  - docs/coding-guidelines.md
---

## Decided
- A coding agent must not skip, disable or work around a git hook, and this holds when the user asks it to. The org is on GitHub Free, so CI cannot block a merge and the hooks are the only gate before a bad commit or push leaves a machine. Most of the team asks an agent to commit and push for them, so the agent is the one place the bypass can be refused.
- When a hook fails, the agent fixes the cause. When it can't (gitleaks missing, for example), it stops and tells the user what blocks it and the command that fixes it. Skipping is the user's own decision, taken in their own terminal.
- Skipping includes `--no-verify` or `-n`, `HUSKY=0`, changing `core.hooksPath`, editing files in `.husky/`, and editing the lint-staged config or `.gitleaks.toml` to get past a check.

In the code: docs/coding-guidelines.md, section "Never skip the git hooks".
