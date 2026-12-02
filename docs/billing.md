# Billing (Shopify App Pricing)

The app charges merchants through [Shopify App Pricing](https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing).
Plans, prices and trials are defined in the Partner Dashboard, and Shopify hosts the plan selection
page. The app never creates charges: it only checks whether a Shop has an App Subscription and
sends it to the plan page when it does not.

## How it works

1. Every `/app/*` request runs the `app.tsx` loader, which calls `getAppSubscription`
   (`app/server/billing.server.ts`).
2. `app/lib/partner-api.server.ts` asks the Partner API `activeSubscription` query. The result is
   read live every time and never cached.
3. With no subscription, the loader redirects to
   `https://admin.shopify.com/store/:store_handle/charges/:app_handle/pricing_plans` with
   `target: '_top'`, because that page is outside the embedded app frame.
4. After the merchant picks a plan, Shopify redirects to the plan's welcome link (`/app`) and the
   next check sees the new subscription.
5. A throttled or failed Partner API call throws, so a paying merchant is never redirected because
   of an outage.

Shopify App Pricing sends no subscription webhooks, and a live read means a cancellation or freeze
takes effect on the merchant's next `/app` request.

## Billing is off until configured

While any of `SHOPIFY_APP_HANDLE`, `SHOPIFY_APP_GID`, `SHOPIFY_PARTNER_ORG_ID` or
`SHOPIFY_PARTNER_API_ACCESS_TOKEN` is blank, the app does not enforce billing and logs a warning on
each `/app` request. Deployed environments ship with these blank.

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

   Locally, put them in `.env`. Deployed, set the first three under `vars` in the wrangler file and
   the token with `wrangler secret put SHOPIFY_PARTNER_API_ACCESS_TOKEN --config wrangler.<env>.jsonc`.

## Limits

- Only public apps work with the Partner API `activeSubscription` query.
- The Partner API allows four requests per second per client, and every `/app` request makes one
  call. A throttled call fails the request (it does not redirect). If traffic approaches that
  limit, add a short-lived cache in `getAppSubscription`.
- To gate a feature by plan, read `planHandle` from `getAppSubscription`.
