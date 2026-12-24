---
title: "Agent guardrails are a seatbelt, so the real enforcement is code-owner review and production approvers"
author: Hasham
date: 2026-12-09
branch: feat/agent-guardrails
cost: { minutes: 5, tokens: 24348 }
id: l-6e11664d
scope: repo
status: active
replaces: l-fa1eba5c
src: agent
touches:
  - ".github/CODEOWNERS"
  - AGENTS.md
  - CLAUDE.md
  - docs/deployment.md
  - package.json
  - scripts/preflight-dev.js
  - pnpm-workspace.yaml
---

## Decided
- Staging and production change through CI only. Agents get written rules plus a Claude Code deny list for deploy, secret and remote-database commands, and a pre-start check that stops `pnpm dev` when setup is wrong.
- Infra files have code owners, so a change there needs an owner's approval: workflows, wrangler files, Shopify app configs, migrations, the setup script, the agent rules, and package.json.
- package.json is owned because the deploy workflows run the deploy and remote migration scripts it defines. Changing a script there changes what CI does in production.

## Tried and ruled out
- Treating the deny list as a security boundary. Claude Code's own docs say a Bash deny rule does not catch the same program run another way, such as `sh -c '...'` or an absolute path. It stops accidents and lazy agents, not a determined one.
- Leaving package.json out of the code owners to spare Dependabot PRs an owner review. A review bot caught that this left the deploy commands unprotected, so the owners accepted the extra reviews.

## Watch out
- Do not drop package.json from the code owners to unblock a dependency PR. Approve the PR instead.
- pnpm-workspace.yaml (which dependencies may run install scripts in CI) is not owned yet. It is the same kind of exposure, left out to keep the PR small.
- The code-owner file does nothing until the branch rulesets require code owner review, and the `production` GitHub environment still needs required reviewers (the docs already said to add them; they were not set on 2026-12-09). Both are repo settings, not code.
- The deny list only covers Claude Code. Cursor and other agents rely on the rules in AGENTS.md.

In the code: `.claude/settings.json` (permissions.deny), `.github/CODEOWNERS`, `AGENTS.md` (Rules for agents), `scripts/preflight-dev.js` (runs before `pnpm dev`).
