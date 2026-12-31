---
title: "CI runs all checks in one job, so the required check names on GitHub must match it"
author: Hasham
date: 2026-12-31
branch: refactor/single-ci-job
cost: { minutes: 1, tokens: 116448 }
id: l-8144fb72
scope: repo
status: active
src: agent
touches:
  - ".github/workflows/ci.yml"
  - scripts/setup.sh
  - docs/deployment.md
---

## Decided
- Lint, format, type check and tests are named steps of one job, not four jobs. Four jobs repeated the same checkout and install, so one job uses fewer runner minutes.
- Each check runs when setup succeeded and the run isn't cancelled, so one failure doesn't hide the others and the job still fails.

## Watch out
- Branch rules require checks by job name. Renaming or splitting the job leaves a required check that never reports, and no PR can merge until the rule is changed on GitHub.
- A re-run reuses the old workflow. A PR opened before a job rename needs a new commit, an update from the base branch, or close and reopen.
- The branch ruleset on this repo does block merges on failing or missing checks, so older notes and docs saying CI cannot block a merge are out of date.
- The setup wizard keeps its own list of required check names, separate from the workflow. It still listed the four old job names when the jobs were merged, so check it before using the wizard to protect branches.

In the code: .github/workflows/ci.yml, the branch protection stage in scripts/setup.sh, and "One-time GitHub setup" in docs/deployment.md.
