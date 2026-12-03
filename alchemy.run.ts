// Proof of concept. Not used by `pnpm dev`, CI, or `setup.sh`.
//
// One program describes the same Worker and D1 as the three wrangler files. A personal stage gets its own
// Worker and D1, and only `--stage staging` or `--stage prod` uses the names
// those environments already have. Staging and production databases are
// protected, so a plan that would replace or delete them fails before Alchemy
// touches them.
//
// Do not deploy those two stages to try this out. The first deploy that
// applies `./drizzle` copies Wrangler's migration history into
// `__alchemy_migrations` and then leaves Wrangler's table frozen. After that,
// `pnpm db:migrate:*:remote` can re-apply a migration Wrangler thinks is new.
//
// `alchemy dev` and `alchemy deploy` talk to Cloudflare. A bare deploy uses
// stage `live_<user>` and creates new resources; it does not edit the
// existing staging or production Worker. It is not a local D1. `pnpm dev`
// stays on the Shopify CLI and Miniflare.
//
// Alchemy is 2.0.0-beta.88. Expect breaking changes. The CLI needs Node
// 24.11.1 or newer. Connect an account with `alchemy profile edit --add Cloudflare`
// before planning.

import * as Cloudflare from '@alchemy.run/cloudflare';
import * as Alchemy from 'alchemy';
import * as Config from 'effect/Config';
import * as Effect from 'effect/Effect';

const STAGING_WORKER = 'shopify-react-router-starter-staging';
const PRODUCTION_WORKER = 'shopify-react-router-starter';

// Public Shopify client ids, same values as the wrangler `vars` blocks.
// SHOPIFY_API_SECRET, FEATUREBASE_APP_ID and FEATUREBASE_SECRET stay out of
// this file. Alchemy reads them from the environment at deploy time and
// stores them as Worker secrets.
const STAGING_API_KEY = '1df55f5cf6c0e80bff62b6563fdcd4cc';
const PRODUCTION_API_KEY = '9fcf4c60ff0052c701f4dc59be3034e3';

export default Alchemy.Stack(
  'shopify-react-router-starter',
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state(),
  },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    const pinned = stage === 'staging' || stage === 'prod';
    const workerName =
      stage === 'prod' ? PRODUCTION_WORKER : stage === 'staging' ? STAGING_WORKER : undefined;

    const database = yield* Cloudflare.D1.Database('Database', {
      // Unpinned stages get a generated name, so a personal deploy cannot
      // land on the staging or production database.
      ...(workerName === undefined ? {} : { name: workerName }),
      migrations: './drizzle',
    }).pipe(Alchemy.RemovalPolicy.protect(pinned));

    const website = yield* Cloudflare.Website.Vite('Website', {
      ...(workerName === undefined ? {} : { name: workerName }),
      // React Router's server build has no default export. This module wraps
      // it with createRequestHandler, which is also the wrangler `main`.
      main: 'workers/app.ts',
      dev: { port: Number(process.env.PORT ?? 3000) },
      compatibility: { date: '2026-01-01', flags: ['nodejs_compat'] },
      observability:
        stage === 'prod'
          ? {
              enabled: true,
              logs: { enabled: true, invocationLogs: true },
              traces: { enabled: false },
            }
          : stage === 'staging'
            ? {
                enabled: false,
                logs: { enabled: false, invocationLogs: false },
                traces: { enabled: false },
              }
            : undefined,
      env: {
        DB: database,
        SCOPES: 'read_products',
        // The URL this Worker is actually served at, instead of a hardcoded
        // workers.dev host. Shopify's app config still has to match it.
        SHOPIFY_APP_URL: Cloudflare.Worker.URL,
        NODE_ENV: stage === 'prod' ? 'production' : stage === 'staging' ? 'staging' : 'development',
        SHOPIFY_API_KEY:
          stage === 'prod'
            ? PRODUCTION_API_KEY
            : stage === 'staging'
              ? STAGING_API_KEY
              : Config.String('SHOPIFY_API_KEY'),
        SHOPIFY_API_SECRET: Config.Redacted('SHOPIFY_API_SECRET'),
        FEATUREBASE_APP_ID: Config.Redacted('FEATUREBASE_APP_ID'),
        FEATUREBASE_SECRET: Config.Redacted('FEATUREBASE_SECRET'),
        ...(stage === 'prod' ? { POSTHOG_API_HOST: '', POSTHOG_PROJECT_API_KEY: '' } : {}),
      },
    });

    return { url: website.url };
  }),
);
