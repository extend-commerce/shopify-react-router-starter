# Coding Guidelines

Rules for anyone writing code here, people and agents. Read all of it before you write code. One rule per line, each with its reason. A rule tagged `[enforced]` fails a check today (lint, typecheck, CI). Every untagged rule is advisory: nothing checks it, so you do. "Proposed enforcement" at the end lists optional checks that are **not** on.

Already documented elsewhere, not repeated here: [development-practices.md](./development-practices.md) (tooling, admin auth, links, logging, commits), [api.md](./api.md) (tRPC and Hono), [database.md](./database.md) (schema, migrations), [webhooks.md](./webhooks.md), `CONTEXT.md` (domain terms).

## Files and folders

- Name files in kebab-case. Exception: files in `app/routes/` follow React Router's flat-route names (`app._index.tsx`, `webhooks.shop.redact.tsx`), because the name is the URL.
- End a file in `.server.ts` when it touches D1, the Shopify admin client or a secret. React Router keeps `.server` modules out of the client bundle.
- Put a test next to its file as `<name>.test.ts`. No `__tests__` folders, no `.spec`.
- Put code in the layer that already exists. Don't invent `utils/`, `helpers/`, `services/` or `common/`.
  - `app/routes`: loaders, actions, route components
  - `app/server`: persistence and Shopify calls (`*.server.ts`)
  - `app/lib`: pure helpers
  - `app/components`, `app/hooks`: shared UI
  - `app/api`, `app/http`: tRPC and Hono, see [api.md](./api.md)
  - `app/db`, `app/graphql`: schema and queries
- Add a new top-level folder under `app/` only with a written reason in the PR description. Reason: layers stay predictable when the list is short.
- Give a file one concern. If you need "and" to describe it, split it.

## Functions

- Give a function one job that you can state in one sentence without "and".
- Extract a named function when any of these is true:
  - a block needs a comment to say what it does
  - nesting goes past two levels
  - the function passes about 30 lines (a prompt to look, not a limit)
- Keep pure logic (parse, validate, map) out of functions that do I/O. Reason: it tests without stubs.

  ```ts
  // Bad: parses, scrubs and inserts in one function
  async function recordRequest(db, webhook) { /* ...60 lines... */ }

  // Good: pure steps are named and testable alone, the I/O function only sequences them
  const identity = parseShopIdentity(webhook.payload);
  const payload = scrubPayload(webhook.payload);
  await insertRequest(db, { ...identity, payload });
  ```

## Comments

- Write a comment only to say why: a hidden constraint, a race, a Shopify quirk, a workaround. Never say what the code does. If you want to, rename or extract instead.
- No commented-out code, no section banners, no changelog comments.
- Don't write `@param` or `@returns` that repeat the types.
- Put JSDoc on an exported function only for what its signature can't show (throws, side effects, ordering guarantees). Keep it to a few lines.
- Put long design explanations in `docs/`, not in the code.
- Write `TODO` only with a ticket reference. Reason: an unowned TODO never gets done.

## Naming

- Name functions with verbs (`getShop`, `ensureShop`) and values with nouns.
- Start booleans with `is`, `has`, `should` or `can`.
- Don't abbreviate, except `id`, `url`, `db`.
- Don't use `data`, `info`, `result`, `item`, `temp` or `handle*` as a whole name.
- Name what a thing holds or does, not its type: `shops`, not `shopArray`.
- Name callback parameters for the thing: `shops.map(shop => ...)`, not `s =>`.
- Use the exact terms in `CONTEXT.md` (Shop, Reinstall, Shopify Plan, Session, GDPR Request) in identifiers, comments, logs and errors. Don't use their "Avoid" words.
- Add a new domain term to `CONTEXT.md` in the same change that introduces it.

## TypeScript

- No `any`. `[enforced]`
- No non-null `!`. `[enforced]`
- Give `@ts-expect-error` a reason of 10+ characters, and never use `@ts-ignore`. `[enforced]`
- No `?.` on values the type says are never null or undefined. `[enforced]`
- Write `import { type X }` for type-only imports. `[enforced]`
- No `as` type assertions. `as const` and `satisfies` are fine.
  - Narrow with a type guard or a `zod` parse.
  - In tests build partial objects with `fromPartial()`.
  - If a cast truly can't be avoided, disable the lint on that line with a reason.
- Don't monkey-patch types: no `declare module`, `declare global`, `Window` or prototype augmentation, and no casts or `@ts-expect-error` to make a type fit.
  - Only exception: a real gap in a third-party library's types. Keep it in one `.d.ts` file with a comment naming the package and why, as `app/app-bridge.d.ts` does.
- Use string-literal unions, not `enum`.
- Annotate the return type of exported functions in `app/server`, `app/lib` and `app/api`. Let small private functions and route module exports (`loader`, `action`, the component) infer.

## Code style

- Return early. No `else` after a `return`.
- No nested ternaries.
- No boolean flag parameters. Split the function or pass a named option.
- More than 3 parameters means one options object. Framework-fixed signatures are exempt.
- Name a number or string that appears in two places as a constant.
- Use `async/await`, not `.then()` chains.
- Don't mutate arguments. Return a new value.
- Delete dead code and unused exports.
- Leave no unused locals or parameters. `[enforced]`

## Errors

- Throw for failures. Return a string-literal outcome for expected results (`'redacted' | 'skipped'`). Never return `null` to mean "it failed".
- Wrap with `new Error(message, { cause })` so the original error survives.
- Never swallow an error. No empty `catch` (`[enforced]`), and no catch-log-continue unless the handler must still answer (webhooks).
- Throw `TRPCError` only in `app/api`, `Response` only in routes and `app/http`, plain `Error` everywhere else.
- Validate untrusted input (webhook payloads, request bodies, query params) with `zod` at the boundary.

  ```ts
  // Bad
  const current = payload.current as string[];
  // Good
  const current = z.array(z.string()).parse(payload.current);
  ```

## Logging

Tooling and setup are in [development-practices.md](./development-practices.md#logging). Use `app/lib/logger`, never `console.*`. `[enforced]`

- Log in routes, handlers and middleware. Never log in persistence functions (the data-access functions in `app/server`). Let them throw and log where the error is handled.
- Write a fixed message and put variable data in the properties object: `logger.info('Received webhook', { topic })`, not `` `Received ${topic}` ``. Reason: fixed messages can be searched.
- Never log tokens, secrets, session objects or customer email, phone or address.
- Pick the level by who must act: `error` needs a human, `warn` is a handled oddity, `info` is a lifecycle event, `debug` is developer detail.
- Log an error once, where it is handled, not at every layer it passes through.

## Layers and boundaries

- Keep loaders and actions thin: authenticate, parse input, call one function in `app/server`, return.
- Write every Drizzle query in `app/server`. Import `drizzle-orm` and `app/db/schema` nowhere else, except `app/db.server.ts`, `app/db/` and `app/shopify.server.ts`.
- Call `authenticate.admin(request)` in every admin loader and action, and use the `shop` it returns.
- Don't import `*.server` modules from client-side code.
- Use Hono only in `app/http`, and don't import Hono, `app/http` or `app/routes` from `app/api`. `[enforced]`
- Don't import `app/*` from extensions or `packages/api-client`. `[enforced]`
- Take the shop and customer from verified context (`authenticate.*`, tRPC `ctx`), never from request input, and filter every query by them.
- Import across folders with the `app/...` alias. Use `./` only for files in the same folder, never `../`.
- Don't write barrel files (an `index.ts` that only re-exports). Import the module directly. An `index.ts` holding real code, or a declared entry point such as `app/api/index.ts`, is fine.
- Don't create circular imports.
- Use `export default` only in route modules and framework entry files. Everything else uses named exports.

## Database

Schema and migration workflow are in [database.md](./database.md).

- Access data only through Drizzle. Raw SQL is only the `sql` template for an expression inside a Drizzle query, never string-built SQL.
- Make writes that must succeed together one `db.batch`. D1 has no interactive transactions.
- Never edit or delete a committed migration. Add a new one.
- Call out any migration that drops or renames a table or column, or rewrites data, in the PR description for review.
- Give every persistence function `db: Database` as its first parameter. Never import the `db` singleton in `app/server`.

## React components

- Declare components as `function Name(props)`, not `const Name = () =>`. Reason: stack traces stay readable.
- Type props as `interface <Component>Props` above the component, and destructure them in the signature.
- Load data in loaders and mutate in actions. Don't `useEffect` + `fetch`, and don't `useEffect` for state you can derive while rendering.
- Keep a component used by one route in that route file. Move it to `app/components/<kebab-name>.tsx` when a second route needs it, one component per file.
- Navigate with `<s-link href="/app/...">`, never a plain `<a href>`. Reason: a full reload drops the `shop` and `id_token` params and auth fails.

## UI and design

Taste comes first from [Shopify's app design principles](https://shopify.dev/docs/apps/design). On top of that, two layers:

- Apple-style restraint: calm layouts, clear hierarchy, nothing decorative.
- Emil Kowalski's interaction polish: short ease-out motion that has a purpose, press and hover feedback.

If you have the `emil:apple-design` and `emil:emil-design-eng` skills, load them before building a screen. Their sources: [Apple-style design](https://aiforui.dev/skills/apple-design), [Emil Kowalski's design engineering](https://aiforui.dev/skills/emil-design-eng). If a linked Shopify page disagrees with this section, the page wins.

- Build admin screens with Polaris web components 2.0 (`<s-*>`). Don't hand-roll HTML for something Polaris has.
- Build a settings screen as one `<s-section>` per group, titled by its own heading and subheading. Don't put the title in a column beside the card.
- Save through App Bridge's save bar, never the page's own save buttons. Built for Shopify rejects own buttons when the save bar could be used.
- Where Polaris has no matching component, use:
  - sections instead of tabs
  - a modal instead of a side sheet
  - an Undo toast instead of a confirmation step
  - a popover with a search field instead of a combobox
  - Shopify's resource picker for products and collections
- Show a setting that needs a higher plan as disabled with a label, never hidden (Built for Shopify 4.3.7).
- Show errors only after the merchant tries to save. Put each next to its field and move focus to the first.
- Respect reduced motion. A library's inline transition (dnd-kit's, for example) overrides the CSS class, so check the setting in code and drop the transition yourself.
- Use Tailwind only for effects Polaris doesn't have (hover, press, drag lift, reveal fades).
  - Turn off its CSS reset so the admin's own styles stay intact: one CSS file that imports only Tailwind's theme and utilities layers.
  - If `@tailwindcss/vite` isn't in `package.json`, this project predates the Tailwind setup. Set it up before building UI: add `@tailwindcss/vite`, register it in `vite.config.ts`, add that CSS file. Reference: branch `prototype/admin-product-table-polaris` in the `b2b-quick-order-cloudflare` repo (never merged).
  - Tailwind classes style only plain wrapper elements. Polaris components render in shadow DOM and ignore them.
- Use dnd-kit's stable packages (`@dnd-kit/core` 6, `@dnd-kit/sortable` 10) for drag to reorder, by mouse and keyboard. Not the pre-1.0 `@dnd-kit/react`.
- Give a ref on a Polaris element its own element type, for example `ComponentRef<'s-search-field'>`. A plain `HTMLElement` fails the type check.
- Check every finished screen in the real Shopify admin against the design guidelines and Built for Shopify.

Sources: [layout](https://shopify.dev/docs/apps/design/layout), [Polaris web components](https://shopify.dev/docs/api/app-home/polaris-web-components), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements).

## Copy

The text a merchant reads follows [Shopify's content guidelines](https://shopify.dev/docs/apps/design/content).

- Use American spelling.
- Never show internal codes, ids or enum values. Say "Shopify Plus", not `SHOPIFY_PLUS`.
- Don't use colons in sentences.
- Put no period on one-sentence help text.
- Write an error that says how to fix the problem, not only what failed.
- Use one word per concept, the term from `CONTEXT.md`.

## Security and secrets

- Never hardcode, commit or print a secret, key or token.
  - Local values go in `.env` or `.env.local`.
  - Deployed plain values go in `vars` of the wrangler staging and production config.
  - Deployed secrets go in via `wrangler secret put`.
  - Never create `.dev.vars`: it overrides the Shopify CLI's values.
- Add a new environment variable to `env.d.ts` and [environment-variables.md](./environment-variables.md) in the same change.
- Keep secrets, tokens, session objects and customer email or phone out of logs, error messages, responses and stored payloads.
- Send nothing to the client that isn't deliberately exposed. `app/root.tsx` lists what is; add to that list explicitly.
- Verify every webhook with `authenticate.webhook`, and keep it working after the shop's access token has expired.

## Dependencies

- Don't add a dependency when the platform, an existing dependency or about 20 lines of code does the job.
- A new dependency must run on Cloudflare Workers, be actively maintained, and be named in the PR description with what it replaces.
- Use pnpm only, never npm or yarn.
- Don't touch `allowBuilds` in `pnpm-workspace.yaml` or the pinned `react-router` versions without asking.
- Put tooling that doesn't ship in `devDependencies`.

## Tests

How to run and stub is in [development-practices.md](./development-practices.md#testing).

- Ship a test in the same change for every new function in `app/server`, `app/api` and `app/lib`, and every new loader, action or webhook route. UI components are exempt: Vitest only includes `*.test.ts`.
- Ship a bug fix with a test that fails before the fix and passes after it.
- Name a test as a sentence of behavior: `'completes the request as skipped when the Shop is installed'`. Use one `describe` per unit.
- Assert on outcomes and on what was called, not on internals. No snapshots.
- Never skip, weaken or delete a failing test to get green. Fix the code, or say the test is wrong.
- Don't call the real network or clock: stub `fetch`, use fake timers.

## Before you finish

Run `pnpm run lint`, `pnpm run format:check`, `pnpm run typecheck` and `pnpm run test`. CI runs the same four. `[enforced]`

## Proposed enforcement

None of these is on. Each is a candidate if a rule keeps being broken. "Flags today" is the result of running the rule against this repo with oxlint 1.89 in a scratch config (`.oxlintrc.json` untouched). Where a rule replaces an existing `no-restricted-imports` entry, repeat the Hono group from the existing override, because a later override replaces the rule's options instead of merging.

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
| 16 | Secrets stay out of git | A secret scanner in CI. CI today runs lint, format, typecheck and test only | Not run | Optional, not built |
