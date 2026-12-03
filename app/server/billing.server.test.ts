import { fetchActiveSubscription } from 'app/lib/partner-api.server';
import { describe, expect, it, vi } from 'vitest';

import { getAppSubscription, getBillingConfig, planSelectionUrl } from './billing.server';

vi.mock('app/lib/partner-api.server', () => ({ fetchActiveSubscription: vi.fn() }));

const config = {
  orgId: '1',
  accessToken: 'token',
  appGid: 'gid://shopify/App/9',
  appHandle: 'app',
};
const subscription = {
  planHandle: 'pro',
  billingPeriod: 'MONTHLY',
  trialEndsAt: null,
  cancelAtEndOfCycle: false,
};

describe('getBillingConfig', () => {
  const env = {
    SHOPIFY_PARTNER_ORG_ID: '1',
    SHOPIFY_PARTNER_API_ACCESS_TOKEN: 'token',
    SHOPIFY_APP_GID: 'gid://shopify/App/9',
    SHOPIFY_APP_HANDLE: 'app',
  };

  it('returns the settings when all are set', () => {
    expect(getBillingConfig(env)).toEqual(config);
  });

  it.each(Object.keys(env))('returns null when %s is blank', key => {
    expect(getBillingConfig({ ...env, [key]: '' })).toBeNull();
  });
});

describe('planSelectionUrl', () => {
  it('points at the hosted plan selection page', () => {
    expect(planSelectionUrl('cool-shop.myshopify.com', 'my-app')).toBe(
      'https://admin.shopify.com/store/cool-shop/charges/my-app/pricing_plans',
    );
  });
});

describe('getAppSubscription', () => {
  it('reads the subscription live from the Partner API by Shop GID', async () => {
    vi.mocked(fetchActiveSubscription).mockResolvedValueOnce(subscription);

    await expect(getAppSubscription({ id: 42 }, config)).resolves.toEqual(subscription);
    expect(fetchActiveSubscription).toHaveBeenCalledWith(config, 'gid://shopify/Shop/42');
  });

  it('returns null when Shopify confirms there is no subscription', async () => {
    vi.mocked(fetchActiveSubscription).mockResolvedValueOnce(null);

    await expect(getAppSubscription({ id: 42 }, config)).resolves.toBeNull();
  });

  it('propagates a Partner API failure', async () => {
    vi.mocked(fetchActiveSubscription).mockRejectedValueOnce(new Error('throttled'));

    await expect(getAppSubscription({ id: 42 }, config)).rejects.toThrow('throttled');
  });
});
