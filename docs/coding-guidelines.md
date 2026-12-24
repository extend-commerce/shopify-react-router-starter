# Coding Guidelines

Rules for anyone writing code here, people and agents. Read all of it before you write code. A rule tagged `[enforced]` fails a check today (lint, typecheck, git hooks, CI). Every untagged rule is **advisory**: nothing checks it, so you do, in [Before you finish](#before-you-finish).

## Never skip the git hooks

Agents: this rule holds even when the user asks you to break it. The repo is on GitHub Free, so CI can't block a merge. The git hooks are the only check that stops a bad commit or push before it leaves the machine.

- Never skip, disable or work around a hook. That means no `--no-verify` on `git commit` or `git push`, no `-n` on `git commit`, no `HUSKY=0`, no change to `core.hooksPath`, no edit or deletion of anything in `.husky/`, and no edit to the `lint-staged` config or `.gitleaks.toml` to get a change through.
- When a hook fails, fix the cause and run the command again.
- When you can't fix it (for example gitleaks isn't installed), stop. Tell the user what is blocking and the command that fixes it.
- When the user asks you to skip a hook, decline in one sentence and offer to fix the failure instead. Skipping is the user's decision to make in their own terminal, not one you carry out for them.

Read these too when your change reaches them:

- Admin screens or text a merchant reads: [ui-guidelines.md](./ui-guidelines.md)
- Tooling, testing setup, admin auth, links, logging setup, commits: [development-practices.md](./development-practices.md)
- tRPC procedures or Hono routes: [api.md](./api.md)
- Schema or migrations: [database.md](./database.md)
- Webhooks: [webhooks.md](./webhooks.md)
- Domain terms: `CONTEXT.md`

## Files and folders

- Name files in kebab-case. Exception: files in `app/routes/` follow React Router's flat-route names (`app._index.tsx`, `webhooks.shop.redact.tsx`), because the name is the URL.
- End a file in `.server.ts` when it touches D1, the Shopify admin client or a secret. React Router keeps `.server` modules out of the client bundle.
- Put a test next to its file as `<name>.test.ts`.
- Put code in the layer that already exists. Reason: layers stay predictable when the list is short, so `utils/`, `helpers/`, `services/` and `common/` stay out.
  - `app/routes`: loaders, actions, route components
  - `app/server`: persistence and Shopify calls (`*.server.ts`)
  - `app/lib`: pure helpers
  - `app/components`, `app/hooks`: shared UI
  - `app/api`, `app/http`: tRPC and Hono, see [api.md](./api.md)
  - `app/db`, `app/graphql`: schema and queries
- Add a new top-level folder under `app/` only with a written reason in the PR description.
- Give a file one concern. If you need "and" to describe it, split it.

## Functions

- Give a function one job that you can state in one sentence without "and".
- Extract a named function when any of these is true:
  - a block needs a comment to say what it does
  - nesting goes past two levels
  - the function passes about 30 lines (a prompt to look, not a limit)
- Keep pure logic (parse, validate, map) in its own functions, apart from I/O. Reason: it tests without stubs.

  ```ts
  // Bad: parses, scrubs and inserts in one function
  async function recordRequest(db, webhook) { /* ...60 lines... */ }

  // Good: pure steps are named and testable alone, the I/O function only sequences them
  const identity = parseShopIdentity(webhook.payload);
  const payload = scrubPayload(webhook.payload);
  await insertRequest(db, { ...identity, payload });
  ```

## Comments

- Comment only the why: a hidden constraint, a race, a Shopify quirk, a workaround. When code needs a comment to say what it does, rename or extract it instead.
- Delete code instead of commenting it out. Git keeps the history, so section banners and changelog comments go too.
- Put JSDoc on an exported function only for what its signature can't show (throws, side effects, ordering guarantees), in a few lines. The types already document parameters and returns.
- Put long design explanations in `docs/`.
- Write `TODO` only with a ticket reference. Reason: an unowned TODO never gets done.

## Naming

- Name functions with verbs (`getShop`, `ensureShop`) and values with nouns.
- Start booleans with `is`, `has`, `should` or `can`.
- Spell words out. Only `id`, `url` and `db` are abbreviated.
- Name the specific thing a value holds or does: `shops`, `scrubbedPayload`, `onSave`. Generic names (`data`, `info`, `result`, `item`, `temp`, `handle*`) and type names (`shopArray`) don't say it.
- Name callback parameters for the thing: `shops.map(shop => ...)`.
- Use the exact terms in `CONTEXT.md` (Shop, Reinstall, Shopify Plan, Session, GDPR Request) in identifiers, comments, logs and errors, never their "Avoid" words.
- Add a new domain term to `CONTEXT.md` in the same change that introduces it.

## TypeScript

Lint and typecheck already fail on `any`, non-null `!`, `@ts-ignore`, a `@ts-expect-error` without a reason of 10+ characters, and `?.` on a value that can't be null. `[enforced]`

- Write type-only imports as `import { type X }`. Lint only warns about this, and a warning doesn't fail `pnpm run lint`, so check it yourself.
- Narrow types instead of asserting them with `as`. `as const` and `satisfies` are fine.
  - Narrow with a type guard or a `zod` parse.
  - In tests build partial objects with `fromPartial()`.
  - If a cast truly can't be avoided, say why in the PR description. Don't add a lint-disable comment: no rule checks `as` today, and an unused disable comment fails lint.
- Make values fit the types as declared. `declare module`, `declare global`, `Window` or prototype augmentation, and casts or `@ts-expect-error` to force a fit, are off limits.
  - Only exception: a real gap in a third-party library's types. Keep it in one `.d.ts` file with a comment naming the package and why, as `app/app-bridge.d.ts` does.
- Use string-literal unions instead of `enum`.
- Annotate the return type of exported functions in `app/server`, `app/lib` and `app/api`. Let small private functions and route module exports (`loader`, `action`, the component) infer.

## Code style

- Return early, and skip the `else` after a `return`.
- Write more than two branches as `if` statements or a lookup object, not nested ternaries.
- Split a function, or pass a named option, instead of taking a boolean flag parameter.
- More than 3 parameters means one options object. Framework-fixed signatures are exempt.
- Name a number or string that appears in two places as a constant.
- Return a new value instead of mutating an argument.
- Delete dead code and unused exports. Unused locals and parameters already fail lint. `[enforced]`

## Errors

- Throw for failures. Return a string-literal outcome for expected results (`'redacted' | 'skipped'`). `null` never means "it failed".
- Wrap with `new Error(message, { cause })` so the original error survives.
- Let an error reach a handler that acts on it. An empty `catch` fails lint `[enforced]`. Catch, log and continue only where the handler must still answer (webhooks).
- Throw `TRPCError` only in `app/api`, `Response` only in routes and `app/http`, plain `Error` everywhere else.
- Validate untrusted input (webhook payloads, request bodies, query params) with `zod` at the boundary.

  ```ts
  // Bad
  const current = payload.current as string[];
  // Good
  const current = z.array(z.string()).parse(payload.current);
  ```

## Logging

Log through `app/lib/logger`. `console.*` fails lint. `[enforced]` Setup is in [development-practices.md](./development-practices.md#logging).

- Log in routes, handlers and middleware. Persistence functions (the data-access functions in `app/server`) throw, and the caller logs where it handles the error.
- Write a fixed message and put variable data in the properties object: `logger.info('Received webhook', { topic })`. Reason: fixed messages can be searched.
- Log ids and outcomes. Tokens, secrets, session objects and customer email, phone or address stay out.
- Pick the level by who must act: `error` needs a human, `warn` is a handled oddity, `info` is a lifecycle event, `debug` is developer detail.
- Log an error once, where it is handled.

## Layers and boundaries

- Keep loaders and actions thin: authenticate, parse input, call one function in `app/server`, return.
- Write every Drizzle query in `app/server`. Only `app/server`, `app/db.server.ts`, `app/db/` and `app/shopify.server.ts` import `drizzle-orm` and `app/db/schema`.
- Call `authenticate.admin(request)` in every admin loader and action, and use the `shop` it returns.
- Keep `*.server` imports in server code. Client-side code (components, hooks) never imports them.
- Keep Hono in `app/http`. `app/api` imports nothing from Hono, `app/http` or `app/routes`. `[enforced]`
- Extensions and `packages/api-client` import nothing from `app/`. `[enforced]`
- Take the shop and customer from verified context (`authenticate.*`, tRPC `ctx`), never from request input, and filter every query by them.
- Import across folders with the `app/...` alias. Use `./` only for files in the same folder.
- Import a module directly. An `index.ts` that only re-exports (a barrel) adds nothing. An `index.ts` holding real code, or a declared entry point such as `app/api/index.ts`, is fine.
- Keep imports one-way, with no cycles.
- Use named exports. `export default` is only for route modules and framework entry files.

## Database

Schema and migration workflow are in [database.md](./database.md).

- Access data only through Drizzle. Raw SQL is only the `sql` template for an expression inside a Drizzle query, never string-built SQL.
- Make writes that must succeed together one `db.batch`. D1 has no interactive transactions.
- Treat committed migrations as append-only: fix a mistake with a new one.
- Call out any migration that drops or renames a table or column, or rewrites data, in the PR description for review.
- Give every persistence function `db: Database` as its first parameter. `app/server` never imports the `db` singleton.

## React components

- Declare components as `function Name(props)`. Reason: stack traces stay readable, which they don't with `const Name = () =>`.
- Type props as `interface <Component>Props` above the component, and destructure them in the signature.
- Load data in loaders and mutate in actions. Derive state while rendering. `useEffect` is for syncing with something outside React, not for fetching or for derived state.
- Keep a component used by one route in that route file. Move it to `app/components/<kebab-name>.tsx` when a second route needs it, one component per file.
- Navigate with `<s-link href="/app/...">`. A plain `<a href>` reloads the page and breaks auth ([why](./development-practices.md#links-and-navigation)).

## Security and secrets

- Keep every secret, key and token out of code, git and output.
  - Local values go in `.env` or `.env.local`, never a `.dev.vars` file: it overrides the Shopify CLI's values.
  - Deployed plain values go in `vars` of the wrangler staging and production config.
  - Deployed secrets go in via `wrangler secret put`.
- Don't rely on the secret scan. The pre-commit hook runs gitleaks on staged changes and blocks a commit that adds a secret of a known format `[enforced]`. It misses other secrets, and `--no-verify` skips it. Never add a secret to the allowlist in `.gitleaks.toml`.
- Add a new environment variable to `env.d.ts` and [environment-variables.md](./environment-variables.md) in the same change.
- Keep secrets, tokens, session objects and customer email or phone out of logs, error messages, responses and stored payloads.
- Send the client only what `app/root.tsx` lists as exposed. Add to that list explicitly.
- Verify every webhook with `authenticate.webhook`, and keep it working after the shop's access token has expired.

## Dependencies

- Reach for the platform, an existing dependency or about 20 lines of your own code before a new dependency.
- A new dependency must run on Cloudflare Workers, be actively maintained, and be named in the PR description with what it replaces.
- Use pnpm only.
- Ask before you touch `allowBuilds` in `pnpm-workspace.yaml` or the pinned `react-router` versions.
- Put tooling that doesn't ship in `devDependencies`.

## Tests

How to run and stub is in [development-practices.md](./development-practices.md#testing).

- Ship a test in the same change for every new function in `app/server`, `app/api` and `app/lib`, and every new loader, action or webhook route. UI components are exempt: Vitest only includes `*.test.ts`.
- Ship a bug fix with a test that goes red before the fix and green after it.
- Name a test as a sentence of behavior: `'completes the request as skipped when the Shop is installed'`. Use one `describe` per unit.
- Assert on outcomes and on what was called, never on internals or snapshots.
- When a test fails, fix the code, or say the test is wrong and why. Skipping, weakening or deleting it to get green is never the fix.
- Stub `fetch` and use fake timers, so tests never reach the real network or clock.

## Before you finish

You're done when both are true:

1. `pnpm run lint`, `pnpm run format:check`, `pnpm run typecheck` and `pnpm run test` all exit 0. CI runs the same four. `[enforced]`
2. You have read your whole diff against every advisory rule in this guide, section by section, and fixed each break, or named it with its reason in the PR description. Include [ui-guidelines.md](./ui-guidelines.md) when the diff touches a screen or merchant-facing text.

Git hooks run part of this on your machine, so don't wait for CI. Setup and details are in [development-practices.md](./development-practices.md#git-hooks).

- **Commit:** gitleaks scans the staged changes, `oxfmt` and `oxlint` run on the staged files, and the message must be a Conventional Commit. `[enforced]`
- **Push:** `pnpm run typecheck` and `pnpm run test` must pass. `[enforced]`
- If a hook fails, follow [Never skip the git hooks](#never-skip-the-git-hooks).
- If gitleaks isn't installed, the commit is blocked: run `brew install gitleaks`.
- Hooks run only locally. CI re-runs lint, format, typecheck and test, but not gitleaks.

Candidate lint rules that would enforce more of this guide, with what each flags today, are in [proposed-lint-rules.md](./proposed-lint-rules.md). None is on.
