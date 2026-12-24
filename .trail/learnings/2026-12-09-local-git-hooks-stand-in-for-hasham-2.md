---
title: "Local git hooks stand in for merge checks, because GitHub Free can't block a failing CI"
author: Hasham
date: 2026-12-09
branch: feat/pre-commit-hooks
cost: { minutes: 8, tokens: 67070 }
id: l-d0b58ebc
scope: repo
status: active
replaces: l-f286d0c1
src: agent
touches:
  - package.json
  - docs/development-practices.md
---

## Decided
- The org is on GitHub Free, so a failing CI run does not stop a merge. The checks that matter run on each person's machine instead. Commits run a secret scan, then format and lint on staged files. Pushes run the type check and the tests. The commit message format is checked last.
- A commit is blocked when gitleaks is not installed, rather than skipped. A silent skip would remove the protection on any machine that lacks it.
- Hooks are split by speed: slow checks (type check, tests) sit on push, not commit, so commits stay quick.
- The secret allowlist must require both the file path and the key name to match. With gitleaks' default OR, the path alone would hide every key in the wrangler configs.

## Watch out
- `git commit --no-verify` skips the pre-commit and commit-msg hooks but not prepare-commit-msg, so the Commitizen prompt still opens. `git push --no-verify` skips pre-push. Hooks never run in CI, which has to run the same checks.
- The pre-push hook checks the working tree, not the commits being pushed.
- The Shopify client id in the wrangler configs looks like an API key to gitleaks. It is public on purpose, so only that key is allowed in those files. A real secret must never be added there.
- lint-staged 17 needs Node 22.22.1 or newer, while the repo allows Node 22.12. Stay on lint-staged 16 until the minimum Node version is raised.

In the code: .husky/pre-commit, .husky/pre-push, .husky/prepare-commit-msg, .gitleaks.toml, and the "lint-staged" block in package.json. Explained in docs/development-practices.md under "Git Hooks".
