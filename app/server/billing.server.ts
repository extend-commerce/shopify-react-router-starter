import {
  fetchActiveSubscription,
  type PartnerActiveSubscription,
  type PartnerApiConfig,
} from 'app/lib/partner-api.server';

import { type Shop } from './shop.server';

/** What the app needs to gate on billing: the Partner API client plus the app's handle. */
export interface BillingConfig extends PartnerApiConfig {
  /** The `handle` of the app, used in the hosted plan selection page URL. */
  appHandle: string;
}

/** A Shop's active subscription to the app. */
export type AppSubscription = PartnerActiveSubscription;

/**
 * Reads the billing settings from the environment.
 *
 * @returns The settings, or `null` while any of them is blank. Deployed environments require all
 * four as Worker secrets; locally a blank value leaves billing unenforced.
 */
export function getBillingConfig(env: NodeJS.ProcessEnv = process.env): BillingConfig | null {
  const orgId = env.SHOPIFY_PARTNER_ORG_ID;
  const accessToken = env.SHOPIFY_PARTNER_API_ACCESS_TOKEN;
  const appGid = env.SHOPIFY_APP_GID;
  const appHandle = env.SHOPIFY_APP_HANDLE;
  if (!orgId || !accessToken || !appGid || !appHandle) return null;
  return { orgId, accessToken, appGid, appHandle };
}

/**
 * The plan selection page that Shopify hosts for the app inside the Shopify admin.
 *
 * @param domain The Shop's `*.myshopify.com` domain.
 * @param appHandle The `handle` of the app.
 */
export function planSelectionUrl(domain: string, appHandle: string): string {
  const storeHandle = domain.replace(/\.myshopify\.com$/, '');
  return `https://admin.shopify.com/store/${storeHandle}/charges/${appHandle}/pricing_plans`;
}

const SUBSCRIPTION_CACHE_TTL_MS = 60_000;

interface CachedSubscription {
  subscription: AppSubscription;
  expiresAt: number;
}

const activeSubscriptionCache = new Map<string, CachedSubscription>();

/**
 * Reads the Shop's active App Subscription from the Partner API. An active subscription is cached
 * for 60 seconds per Shop; a missing subscription and failures are not cached, so a merchant who
 * just paid is seen on the next request.
 *
 * @param shop The Shop from the authenticated admin request.
 * @param config The billing settings.
 * @returns The subscription, or `null` when Shopify confirms the Shop has none.
 * @throws If the Partner API call fails or is throttled. Callers must not treat that as "no
 * subscription".
 */
export async function getAppSubscription(
  shop: Pick<Shop, 'id'>,
  config: PartnerApiConfig,
): Promise<AppSubscription | null> {
  const cacheKey = `${config.orgId}:${config.appGid}:${shop.id}`;
  const cached = activeSubscriptionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.subscription;
  activeSubscriptionCache.delete(cacheKey);

  const subscription = await fetchActiveSubscription(config, `gid://shopify/Shop/${shop.id}`);
  if (subscription) {
    activeSubscriptionCache.set(cacheKey, {
      subscription,
      expiresAt: Date.now() + SUBSCRIPTION_CACHE_TTL_MS,
    });
  }
  return subscription;
}
