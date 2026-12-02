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
 * @returns The settings, or `null` while any of them is blank. Billing is then not enforced, so a
 * checkout of the starter without Partner API credentials still runs.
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

/**
 * Reads the Shop's active App Subscription live from the Partner API. Nothing is cached, so every
 * call is one Partner API request (limited to four per second per client).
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
  return fetchActiveSubscription(config, `gid://shopify/Shop/${shop.id}`);
}
