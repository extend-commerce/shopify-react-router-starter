# Proposed Lint Rules

Candidate checks that would enforce rules in [coding-guidelines.md](./coding-guidelines.md). **None of these is on.** A rule is adopted only when the team decides it, usually because the advisory rule keeps being broken.

"Flags today" is the result of running the rule against this repo with oxlint 1.89 in a scratch config (`.oxlintrc.json` untouched). Where a rule replaces an existing `no-restricted-imports` entry, repeat the Hono group from the existing override, because a later override replaces the rule's options instead of merging.

| # | Backs rule | Rule or config | Flags today | Verdict |
| --- | --- | --- | --- | --- |
| 1 | No `as` | `"typescript/consistent-type-assertions": ["error", { "assertionStyle": "never" }]` | 9 spots: 5 in production (`gdpr-request.server.ts` x3, `webhook-auth-fallback.ts:29`, `webhooks.app.scopes_update.tsx:15`), 4 in tests (`shopify.server.test.ts` x3, `webhook-auth-fallback.canary.test.ts:87`) | Adopt |
| 2 | Drizzle only in `app/server` | `no-restricted-imports` patterns `drizzle-orm`, `drizzle-orm/*`, `app/db/schema` in an override for `app/{routes,api,http,lib,components,hooks}/**` and `workers/**` | 2 imports in 1 file: `webhooks.app.scopes_update.tsx` | Adopt |
| 3 | No `../` imports | `no-restricted-imports` pattern `../*` | 12 imports: 6 in production (`api/*/features/session.ts` x2, `http/surfaces/*.ts` x2, `lib/logger/config.ts`, `workers/app.ts`), 6 in tests. Unverified: whether `workers/app.ts` can use the `app/*` alias | Optional |
| 4 | Named exports only | `import/no-default-export`, turned off for `app/routes/**`, `app/root.tsx`, `app/routes.ts`, `app/entry.server.tsx`, `workers/app.ts` | 2: `app/lib/logger/index.ts:57` and `app/shopify.server.ts:61`. Their importers must change too | Optional |
| 5 | No circular imports | `"import/no-cycle": "error"` | 0 | Adopt (free) |
| 6 | No nested ternary, no `else` after `return` | `"no-nested-ternary": "error"`, `"no-else-return": "error"` | 0 | Adopt (free) |
| 7 | No skipped or focused tests | `"jest/no-disabled-tests": "error"`, `"jest/no-focused-tests": "error"`. Checked that both fire on `it.skip` and `it.only` in a Vitest file | 0 | Adopt (free) |
| 8 | More than 3 parameters | `"max-params": ["error", { "max": 3 }]` | 1: `handleRequest` in `entry.server.tsx` (4, fixed by React Router) | Skip: would need a disable |
| 9 | Function size | `"max-lines-per-function": ["error", { "max": 30, "skipBlankLines": true, "skipComments": true }]` | 4 in production: `authenticateWebhookWithFallback` (41), `ensureShop` (32), `handleRequest` (32), `recordGdprRequest` (31). Test `describe` blocks also fail | Skip: you chose guidance over a line count |
| 10 | Annotate exported return types | `"typescript/explicit-module-boundary-types": "error"` | 24, mostly route `loader`, `action` and components | Skip: too noisy |
| 11 | Raw HTML in admin screens | `react/forbid-elements` for `a`, `button`, `input`, `select`, `textarea` | 0 | Skip: you chose no forbidding lints |
| 12 | `enum` ban | No oxlint 1.89 rule exists | n/a | Stays advisory |
| 13 | Closed list of `app/` folders | A Vitest test that compares `readdirSync('app')` with a fixed list, so a new folder must change the test in the same PR | 0 (current folders: `api`, `components`, `db`, `graphql`, `hooks`, `http`, `lib`, `routes`, `server`, `types`) | Optional, not built |
| 14 | A change has a test | A CI step that fails when a changed `*.server.ts` or route file has no changed `*.test.ts` in the same diff | Diff-based, not measurable on the repo as it stands | Optional, not built |
| 15 | Migrations are append-only | A CI step that fails when a file already in `drizzle/` changes | Diff-based, not measurable | Optional, not built |
| 16 | Secrets stay out of git | The pre-commit gitleaks scan is on already. This row is a gitleaks step in CI as a backup for commits that skipped the hook with `--no-verify`. CI today runs lint, format, typecheck and test only | Not run | Optional, not built |
