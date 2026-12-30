import { fetchActiveSubscription } from 'app/lib/partner-api.server';
import { afterEach, describe, expect, it, vi } from 'vitest';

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
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('reads an active subscription from the Partner API by Shop GID on a cache miss', async () => {
    vi.mocked(fetchActiveSubscription).mockResolvedValueOnce(subscription);

    await expect(getAppSubscription({ id: 42 }, config)).resolves.toEqual(subscription);
    expect(fetchActiveSubscription).toHaveBeenCalledWith(config, 'gid://shopify/Shop/42');
  });

  it('caches an active subscription for 60 seconds', async () => {
    vi.useFakeTimers();
    vi.mocked(fetchActiveSubscription).mockResolvedValueOnce(subscription);

    await expect(getAppSubscription({ id: 43 }, config)).resolves.toEqual(subscription);
    await expect(getAppSubscription({ id: 43 }, config)).resolves.toEqual(subscription);
    expect(fetchActiveSubscription).toHaveBeenCalledTimes(1);
  });

  it('re-reads an active subscription after 60 seconds', async () => {
    vi.useFakeTimers();
    vi.mocked(fetchActiveSubscription)
      .mockResolvedValueOnce(subscription)
      .mockResolvedValueOnce({ ...subscription, planHandle: 'basic' });

    await expect(getAppSubscription({ id: 44 }, config)).resolves.toEqual(subscription);
    vi.advanceTimersByTime(60_001);
    await expect(getAppSubscription({ id: 44 }, config)).resolves.toEqual({
      ...subscription,
      planHandle: 'basic',
    });
    expect(fetchActiveSubscription).toHaveBeenCalledTimes(2);
  });

  it('does not cache a Shop with no subscription', async () => {
    vi.mocked(fetchActiveSubscription).mockResolvedValue(null);

    await expect(getAppSubscription({ id: 45 }, config)).resolves.toBeNull();
    await expect(getAppSubscription({ id: 45 }, config)).resolves.toBeNull();
    expect(fetchActiveSubscription).toHaveBeenCalledTimes(2);
  });

  it('does not cache a Partner API failure', async () => {
    vi.mocked(fetchActiveSubscription)
      .mockRejectedValueOnce(new Error('throttled'))
      .mockResolvedValueOnce(subscription);

    await expect(getAppSubscription({ id: 46 }, config)).rejects.toThrow('throttled');
    await expect(getAppSubscription({ id: 46 }, config)).resolves.toEqual(subscription);
    expect(fetchActiveSubscription).toHaveBeenCalledTimes(2);
  });
});
