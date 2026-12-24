---
title: "Local git hooks stand in for merge checks, because GitHub Free can't block a failing CI"
author: Hasham
date: 2026-12-09
branch: feat/pre-commit-hooks
cost: { minutes: 10, tokens: 68796 }
id: l-f286d0c1
scope: repo
status: active
src: agent
touches:
  - ".husky/pre-push"
  - docs/development-practices.md
  - ".gitleaks.toml"
  - ".husky/pre-commit"
  - ".husky/prepare-commit-msg"
  - docs/getting-started.md
  - package.json
  - pnpm-lock.yaml
  - scripts/setup.sh
---

## Decided
- The org is on GitHub Free, so a failing CI run does not stop a merge. The checks that matter run on each person's machine instead. Commits run a secret scan, then format and lint on staged files. Pushes run the type check and the tests. The commit message format is checked last.
- A commit is blocked when gitleaks is not installed, rather than skipped. A silent skip would remove the protection on any machine that lacks it.
- Hooks are split by speed: slow checks (type check, tests) sit on push, not commit, so commits stay quick.

## Watch out
- `--no-verify` skips every hook, and hooks never run in CI. CI still has to run the same checks.
- The pre-push hook checks the working tree, not the commits being pushed.
- The Shopify client id in the wrangler configs looks like an API key to gitleaks. It is public on purpose, so only that key is allowed in those two files. A real secret must never be added there.

In the code: .husky/pre-commit, .husky/pre-push, .husky/prepare-commit-msg, .gitleaks.toml, and the "lint-staged" block in package.json. Explained in docs/development-practices.md under "Git Hooks".
