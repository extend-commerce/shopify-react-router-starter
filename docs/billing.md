# Billing (Shopify App Pricing)

The app charges merchants through [Shopify App Pricing](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing).
Plans, prices and trials are defined in the Partner Dashboard, and Shopify hosts the plan selection
page. The app never creates charges: it only checks whether a Shop has an App Subscription and
sends it to the plan page when it does not.

## How it works

1. Every `/app/*` request runs the `app.tsx` loader, which calls `getAppSubscription`
   (`app/server/billing.server.ts`).
2. `app/lib/partner-api.server.ts` asks the Partner API `activeSubscription` query. An active
   subscription is cached for 60 seconds per Shop in `getAppSubscription`; a Shop with no
   subscription is checked live so a new subscription is seen immediately.
3. With no subscription, the loader redirects to
   `https://admin.shopify.com/store/:store_handle/charges/:app_handle/pricing_plans` with
   `target: '_top'`, because that page is outside the embedded app frame.
4. After the merchant picks a plan, Shopify redirects to the plan's welcome link (`/app`) and the
   next check sees the new subscription.
5. A throttled or failed Partner API call throws, so a paying merchant is never redirected because
   of an outage.

Shopify App Pricing sends no subscription webhooks. A cancellation or freeze is picked up when the
60-second cache expires; a Shop with no subscription is re-checked on every `/app` request.

## Billing configuration

Staging and production require all four values as Worker secrets. Each deployed wrangler file
lists them under `secrets.required`, so `wrangler deploy` fails while any is unset.

Locally, billing is not enforced while any of the four is blank and the app logs a warning on each
`/app` request, so a checkout runs without Partner API credentials.

## Setup

1. In the Partner Dashboard, open the app's listing, then **Pricing content** > **Settings**, and
   select **Shopify App Pricing**. Add at least one plan. Use the $0 private test plan to test.
2. Set each plan's welcome link to `/app`.
3. In the Dev Dashboard, **Organization settings** > **Users** > **Security**, add a Partner API
   client with the **Manage apps** permission and copy its token.
4. Fill in the values:

   | Variable                           | Value                                                                    |
   | ---------------------------------- | ------------------------------------------------------------------------ |
   | `SHOPIFY_APP_HANDLE`               | The app's `handle`                                                       |
   | `SHOPIFY_APP_GID`                  | `gid://shopify/App/{app_id}`, from the Partner Dashboard app URL         |
   | `SHOPIFY_PARTNER_ORG_ID`           | The Partner ID from the Partner Dashboard URL (not the Dev Dashboard id) |
   | `SHOPIFY_PARTNER_API_ACCESS_TOKEN` | The Partner API client token (secret)                                    |

   Locally, put them in `.env`. Deployed, all four are Worker secrets: set each with
   `wrangler secret put <NAME> --config wrangler.<env>.jsonc`.

## Limits

- Only public apps work with the Partner API `activeSubscription` query.
- The Partner API allows four requests per second per client. Active subscriptions are cached for
  60 seconds per Shop; a Shop with no subscription is checked on every `/app` request. If traffic
  from unsubscribed Shops approaches the limit, raise `SUBSCRIPTION_CACHE_TTL_MS` or cache a
  missing subscription briefly.
- To gate a feature by plan, read `planHandle` from `getAppSubscription`.
