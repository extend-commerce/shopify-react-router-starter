import { z } from 'zod';

const PARTNER_API_VERSION = '2026-10';

const ACTIVE_SUBSCRIPTION_QUERY = `#graphql
  query ActiveSubscription($appId: ID!, $shopId: ID!) {
    activeSubscription(appId: $appId, shopId: $shopId) {
      billingPeriod
      cancelAtEndOfCycle
      trialEndsAt
      items {
        handle
      }
    }
  }
`;

const activeSubscriptionSchema = z.object({
  billingPeriod: z.string(),
  cancelAtEndOfCycle: z.boolean().nullish(),
  trialEndsAt: z.string().nullish(),
  items: z.array(z.object({ handle: z.string().nullish() })).nullish(),
});

const responseSchema = z.object({
  data: z.object({ activeSubscription: activeSubscriptionSchema.nullable() }).nullish(),
  errors: z.unknown().optional(),
});

/** Credentials of a Partner API client with the **Manage apps** permission, and the app it queries. */
export interface PartnerApiConfig {
  /** The Partner ID: the number in the Partner Dashboard URL (not the Dev Dashboard organization id). */
  orgId: string;
  accessToken: string;
  /** The app's GID, `gid://shopify/App/{app_id}`. */
  appGid: string;
}

/** A Shop's current subscription to the app, as the Partner API reports it. */
export interface PartnerActiveSubscription {
  /** Handle of the first subscription item, which identifies the plan. */
  planHandle: string | null;
  billingPeriod: string;
  trialEndsAt: Date | null;
  cancelAtEndOfCycle: boolean;
}

/**
 * Asks the Partner API for a Shop's active subscription to the app. It covers Shopify App Pricing
 * and Billing API subscriptions alike. Each call is one live request, against the Partner API's
 * limit of four per second per client. The app's caller, `getAppSubscription`, caches an active
 * subscription for 60 seconds per Shop (see `docs/billing.md`).
 *
 * @param config The Partner API credentials and app GID.
 * @param shopGid The Shop's GID, `gid://shopify/Shop/{id}`.
 * @returns The subscription, or `null` only when Shopify confirms the Shop has none.
 * @throws On a throttled, failed or malformed response, so a paying merchant is never treated as
 * unsubscribed because of an outage.
 */
export async function fetchActiveSubscription(
  config: PartnerApiConfig,
  shopGid: string,
): Promise<PartnerActiveSubscription | null> {
  const response = await fetch(
    `https://partners.shopify.com/${config.orgId}/api/${PARTNER_API_VERSION}/graphql.json`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': config.accessToken,
      },
      body: JSON.stringify({
        query: ACTIVE_SUBSCRIPTION_QUERY,
        variables: { appId: config.appGid, shopId: shopGid },
      }),
    },
  );

  const body: unknown = await response.json().catch(() => null);
  const parsed = responseSchema.safeParse(body);

  if (!response.ok || !parsed.success || parsed.data.errors || !parsed.data.data) {
    const detail = parsed.success ? (parsed.data.errors ?? null) : body;
    throw new Error(`Partner API request failed (${response.status}): ${JSON.stringify(detail)}`);
  }

  const subscription = parsed.data.data.activeSubscription;
  if (!subscription) return null;

  return {
    planHandle: subscription.items?.[0]?.handle ?? null,
    billingPeriod: subscription.billingPeriod,
    trialEndsAt: subscription.trialEndsAt ? new Date(subscription.trialEndsAt) : null,
    cancelAtEndOfCycle: subscription.cancelAtEndOfCycle ?? false,
  };
}
