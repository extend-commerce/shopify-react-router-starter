# Getting Started

This guide will walk you through setting up and running the Shopify React Router Starter locally.

> [!TIP]
> **Run the setup wizard instead of following this by hand:** `./scripts/setup.sh`. It walks you
> through each step and asks for each value. Choose mode 1 to join an existing project (tools,
> install, your own dev app, local DB, first run). Choose mode 2 for a new project from this
> template: it also creates the staging and production Shopify apps, Cloudflare D1 databases and
> Worker secrets, and the GitHub environments, secrets and branch protection. It also rewrites the
> committed config to match.

## Prerequisites

- [Node.js](https://nodejs.org/) (version specified in `.node-version` file)
- [pnpm](https://pnpm.io/)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
- [gitleaks](https://github.com/gitleaks/gitleaks#installing) (`brew install gitleaks`). Without it, commits are blocked, see [Git Hooks](./development-practices.md#git-hooks).

## Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/extend-commerce/shopify-react-router-starter
   cd shopify-react-router-starter
   ```

2. **Install dependencies:**

   ```bash
   pnpm install
   ```

3. **No env file for local Shopify credentials.** `pnpm dev` receives `SHOPIFY_API_KEY`,
   `SHOPIFY_API_SECRET`, and `SCOPES` from the Shopify CLI. Do not create a `.dev.vars` file —
   `pnpm dev` refuses to start when one is present. See
   [environment-variables.md](./environment-variables.md).

4. **Set up the database:**

   The app persists its Sessions, Shops and GDPR Requests on Cloudflare D1 (SQLite) via Drizzle. Local development runs
   against a local D1 database through `wrangler`/miniflare rather than a standalone database
   server — there's no Docker container or connection string to configure. Migrations live in
   `drizzle/` (generate new ones with `pnpm run db:generate` after changing `app/db/schema.ts`) and are
   applied to the local D1 database with `wrangler d1 migrations apply DB --local`, using the `DB`
   binding configured in the root `wrangler.jsonc`. See [database.md](./database.md) for more, and
   [deployment.md](./deployment.md) for the staging/production wrangler configs.

## Shopify App Configuration

To link your local development environment to a specific app in your Shopify Partner account, use the following command:

```bash
pnpm run config:link
```

This will prompt you to select your Shopify organization and the app you want to link to.

## Running the App

To run the app in development mode, use the Shopify CLI:

```bash
pnpm run dev
```

This will start the development server and connect to your Shopify development store.
