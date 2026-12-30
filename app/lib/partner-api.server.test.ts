import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchActiveSubscription } from './partner-api.server';

const config = { orgId: '123', accessToken: 'token', appGid: 'gid://shopify/App/9' };
const shopGid = 'gid://shopify/Shop/42';

function stubFetch(body: unknown, init?: ResponseInit) {
  const fetchMock = vi.fn(async () => Response.json(body, init));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('fetchActiveSubscription', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('queries the Partner API with the access token, app and shop', async () => {
    const fetchMock = stubFetch({ data: { activeSubscription: null } });

    await fetchActiveSubscription(config, shopGid);

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://partners.shopify.com/123/api/2026-10/graphql.json');
    expect(init.headers).toMatchObject({ 'X-Shopify-Access-Token': 'token' });
    expect((JSON.parse(init.body as string) as { variables: unknown }).variables).toEqual({
      appId: 'gid://shopify/App/9',
      shopId: shopGid,
    });
  });

  it('maps an active subscription', async () => {
    stubFetch({
      data: {
        activeSubscription: {
          billingPeriod: 'MONTHLY',
          cancelAtEndOfCycle: true,
          trialEndsAt: '2026-12-10T00:00:00Z',
          items: [{ handle: 'pro' }, { handle: 'usage' }],
        },
      },
    });

    await expect(fetchActiveSubscription(config, shopGid)).resolves.toEqual({
      planHandle: 'pro',
      billingPeriod: 'MONTHLY',
      trialEndsAt: new Date('2026-12-10T00:00:00Z'),
      cancelAtEndOfCycle: true,
    });
  });

  it('defaults optional fields', async () => {
    stubFetch({ data: { activeSubscription: { billingPeriod: 'YEARLY' } } });

    await expect(fetchActiveSubscription(config, shopGid)).resolves.toEqual({
      planHandle: null,
      billingPeriod: 'YEARLY',
      trialEndsAt: null,
      cancelAtEndOfCycle: false,
    });
  });

  it('returns null when Shopify confirms there is no subscription', async () => {
    stubFetch({ data: { activeSubscription: null } });

    await expect(fetchActiveSubscription(config, shopGid)).resolves.toBeNull();
  });

  it('throws on a throttled response instead of reporting no subscription', async () => {
    stubFetch({ errors: [{ message: 'Too many requests' }] }, { status: 429 });

    await expect(fetchActiveSubscription(config, shopGid)).rejects.toThrow(
      'Partner API request failed (429)',
    );
  });

  it('throws on GraphQL errors in a 200 response', async () => {
    stubFetch({ data: null, errors: [{ message: 'Internal error' }] });

    await expect(fetchActiveSubscription(config, shopGid)).rejects.toThrow(
      'Partner API request failed (200)',
    );
  });

  it('throws on a malformed body', async () => {
    stubFetch({ unexpected: true });

    await expect(fetchActiveSubscription(config, shopGid)).rejects.toThrow(
      'Partner API request failed',
    );
  });
});
