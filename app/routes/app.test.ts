import { fromPartial } from '@total-typescript/shoehorn';
import type * as billingServer from 'app/server/billing.server';
import { getAppSubscription, getBillingConfig } from 'app/server/billing.server';
import { authenticate } from 'app/shopify.server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { loader } from './app';

vi.mock('app/lib/logger', () => ({ getLogger: () => ({ warn: vi.fn() }) }));
vi.mock('app/shopify.server', () => ({ authenticate: { admin: vi.fn() } }));
vi.mock('app/server/user.server', () => ({ prepareUserInfo: () => ({}) }));
vi.mock('app/server/billing.server', async importOriginal => ({
  ...(await importOriginal<typeof billingServer>()),
  getBillingConfig: vi.fn(),
  getAppSubscription: vi.fn(),
}));

const billing = {
  orgId: '1',
  accessToken: 'token',
  appGid: 'gid://shopify/App/9',
  appHandle: 'my-app',
};
const shop = { id: 42, myshopifyDomain: 'cool-shop.myshopify.com' };
const redirected = new Response(null, { status: 302 });

describe('app loader billing gate', () => {
  const redirect = vi.fn(() => redirected);

  beforeEach(() => {
    vi.mocked(authenticate.admin).mockResolvedValue(fromPartial({ shop, redirect }));
  });

  function load(url = 'https://app.example.com/app') {
    return loader(fromPartial({ request: new Request(url) }));
  }

  it('does not enforce billing while it is not configured', async () => {
    vi.mocked(getBillingConfig).mockReturnValueOnce(null);

    await expect(load()).resolves.toMatchObject({ apiKey: expect.any(String) });
    expect(getAppSubscription).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('renders the app for an active subscription', async () => {
    vi.mocked(getBillingConfig).mockReturnValueOnce(billing);
    vi.mocked(getAppSubscription).mockResolvedValueOnce(
      fromPartial({ planHandle: 'pro', billingPeriod: 'MONTHLY' }),
    );

    await expect(load()).resolves.toMatchObject({ apiKey: expect.any(String) });
    expect(getAppSubscription).toHaveBeenCalledWith(shop, billing);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('redirects to the hosted plan page, outside the frame, without a subscription', async () => {
    vi.mocked(getBillingConfig).mockReturnValueOnce(billing);
    vi.mocked(getAppSubscription).mockResolvedValueOnce(null);

    await expect(load()).resolves.toBe(redirected);
    expect(redirect).toHaveBeenCalledWith(
      'https://admin.shopify.com/store/cool-shop/charges/my-app/pricing_plans',
      { target: '_top' },
    );
  });

  it('fails the request when the subscription check fails, rather than redirecting', async () => {
    vi.mocked(getBillingConfig).mockReturnValueOnce(billing);
    vi.mocked(getAppSubscription).mockRejectedValueOnce(new Error('throttled'));

    await expect(load()).rejects.toThrow('throttled');
    expect(redirect).not.toHaveBeenCalled();
  });
});
