# UI Guidelines

Rules for admin screens and the text a merchant reads. Read [coding-guidelines.md](./coding-guidelines.md) first: it covers components, data loading and navigation. Everything here is advisory unless tagged `[enforced]`.

## Design

Taste comes first from [Shopify's app design principles](https://shopify.dev/docs/apps/design). On top of that, two layers:

- Apple-style restraint: calm layouts, clear hierarchy, nothing decorative.
- Emil Kowalski's interaction polish: short ease-out motion that has a purpose, press and hover feedback.

If you have the `emil:apple-design` and `emil:emil-design-eng` skills, load them before building a screen. Their sources: [Apple-style design](https://aiforui.dev/skills/apple-design), [Emil Kowalski's design engineering](https://aiforui.dev/skills/emil-design-eng). If a linked Shopify page disagrees with this section, the page wins.

- Build admin screens with Polaris web components 2.0 (`<s-*>`). Use the Polaris component wherever one exists, and hand-written HTML only where none does.
- Build a settings screen as one `<s-section>` per group, titled by its own heading and subheading, with the title inside the card.
- Save through App Bridge's save bar. Built for Shopify rejects a page's own save buttons when the save bar could be used.
- Where Polaris has no matching component, use:
  - sections instead of tabs
  - a modal instead of a side sheet
  - an Undo toast instead of a confirmation step
  - a popover with a search field instead of a combobox
  - Shopify's resource picker for products and collections
- Show a setting that needs a higher plan as disabled with a label, still visible (Built for Shopify 4.3.7).
- Show errors only after the merchant tries to save. Put each next to its field and move focus to the first.
- Respect reduced motion. A library's inline transition (dnd-kit's, for example) overrides the CSS class, so check the setting in code and drop the transition yourself.
- Use Tailwind only for effects Polaris doesn't have (hover, press, drag lift, reveal fades).
  - Keep the admin's own styles intact by loading Tailwind without its CSS reset: one CSS file that imports only Tailwind's theme and utilities layers.
  - If `@tailwindcss/vite` isn't in `package.json`, this project predates the Tailwind setup. Set it up before building UI: add `@tailwindcss/vite`, register it in `vite.config.ts`, add that CSS file. Reference: branch `prototype/admin-product-table-polaris` in the `b2b-quick-order-cloudflare` repo (never merged).
  - Tailwind classes style only plain wrapper elements. Polaris components render in shadow DOM and ignore them.
- Use dnd-kit's stable packages (`@dnd-kit/core` 6, `@dnd-kit/sortable` 10) for drag to reorder, by mouse and keyboard. The pre-1.0 `@dnd-kit/react` is out.
- Give a ref on a Polaris element its own element type, for example `ComponentRef<'s-search-field'>`. A plain `HTMLElement` fails the type check. `[enforced]`

Sources: [layout](https://shopify.dev/docs/apps/design/layout), [Polaris web components](https://shopify.dev/docs/api/app-home/polaris-web-components), [Built for Shopify requirements](https://shopify.dev/docs/apps/launch/built-for-shopify/requirements).

## Copy

The text a merchant reads follows [Shopify's content guidelines](https://shopify.dev/docs/apps/design/content).

- Use American spelling.
- Show merchants plain words for internal codes, ids and enum values: "Shopify Plus", not `SHOPIFY_PLUS`.
- Write sentences without colons.
- End one-sentence help text without a period.
- Write an error that says how to fix the problem, not only what failed.
- Use one word per concept, the term from `CONTEXT.md`.

## Done

A screen is done when you have checked it in the real Shopify admin against every rule above, the design guidelines and Built for Shopify.
