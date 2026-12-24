---
title: "Agent guardrails are a seatbelt, so the real enforcement is code-owner review and production approvers"
author: Hasham
date: 2026-12-09
branch: feat/agent-guardrails
cost: { minutes: 4, tokens: 160700 }
id: l-fa1eba5c
scope: repo
status: active
src: agent
touches:
  - AGENTS.md
  - scripts/preflight-dev.js
---

## Decided
- Staging and production change through CI only. Agents get written rules plus a Claude Code deny list for deploy, secret and remote-database commands, and a pre-start check that stops `pnpm dev` when setup is wrong.
- Infra files (workflows, wrangler files, Shopify app configs, migrations, setup script, the agent rules themselves) have code owners, so a change there needs an owner's approval.

## Tried and ruled out
- Treating the deny list as a security boundary. Claude Code's own docs say a Bash deny rule does not catch the same program run another way, such as `sh -c '...'` or an absolute path. It stops accidents and lazy agents, not a determined one.

## Watch out
- The code-owner file does nothing until the branch rulesets require code owner review, and the `production` GitHub environment still needs required reviewers (the docs already said to add them; they were not set on 2026-12-09). Both are repo settings, not code.
- The deny list only covers Claude Code. Cursor and other agents rely on the rules in AGENTS.md.

In the code: `.claude/settings.json` (permissions.deny), `.github/CODEOWNERS`, `AGENTS.md` (Rules for agents), `scripts/preflight-dev.js` (runs before `pnpm dev`).
