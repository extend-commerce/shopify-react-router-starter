import { fromPartial } from '@total-typescript/shoehorn';
import { type Database } from 'app/db.server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { reportLoggedInUser, reportLoggedInUserInBackground } from './notifications.server';
import { getShop, type Shop } from './shop.server';
import { type User } from './user.server';

vi.mock('./shop.server', () => ({ getShop: vi.fn() }));
const backgroundWork: Promise<unknown>[] = [];
vi.mock('cloudflare:workers', () => ({
  waitUntil: (work: Promise<unknown>) => backgroundWork.push(work),
}));

const db = fromPartial<Database>({});
const shop = fromPartial<Shop>({
  id: 123456789,
  myshopifyDomain: 'acme.myshopify.com',
  email: 'owner@acme.example',
});
const user: User = {
  id: 42,
  first_name: 'Jane',
  last_name: 'Doe',
  email: 'jane@acme.example',
  account_owner: false,
  locale: 'en',
  collaborator: false,
  email_verified: true,
};

const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('NOTIFICATIONS_SHOP_EMAIL_URL', 'https://notifications.example/shop-email');
  vi.stubEnv('NOTIFICATIONS_INGEST_TOKEN', 'ingest-token');
  vi.mocked(getShop).mockResolvedValue(shop);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  backgroundWork.length = 0;
});

describe('reportLoggedInUser', () => {
  it('posts the Shop owner email and the logged in user to the notifications worker', async () => {
    await expect(reportLoggedInUser(db, 'acme.myshopify.com', user)).resolves.toBe('reported');

    expect(fetchMock).toHaveBeenCalledWith('https://notifications.example/shop-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ingest-token' },
      signal: expect.any(AbortSignal),
      body: JSON.stringify({
        shopDomain: 'acme.myshopify.com',
        shopId: '123456789',
        email: 'owner@acme.example',
        user: {
          name: 'Jane Doe',
          email: 'jane@acme.example',
          accountOwner: false,
          collaborator: false,
          emailVerified: true,
        },
      }),
    });
  });

  it('skips without calling the worker when the notifications env is not set', async () => {
    vi.stubEnv('NOTIFICATIONS_INGEST_TOKEN', '');

    await expect(reportLoggedInUser(db, 'acme.myshopify.com', user)).resolves.toBe('skipped');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('skips when the Shop row does not exist yet', async () => {
    vi.mocked(getShop).mockResolvedValue(undefined);

    await expect(reportLoggedInUser(db, 'acme.myshopify.com', user)).resolves.toBe('skipped');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('throws when the worker rejects the report', async () => {
    fetchMock.mockResolvedValueOnce(new Response('Unauthorized', { status: 401 }));

    await expect(reportLoggedInUser(db, 'acme.myshopify.com', user)).rejects.toThrow(
      'Failed to report the logged in user for acme.myshopify.com',
    );
  });
});

describe('reportLoggedInUserInBackground', () => {
  it('reports once the user info resolves', async () => {
    reportLoggedInUserInBackground(
      db,
      'acme.myshopify.com',
      Promise.resolve({ user, featurebaseToken: 'token' }),
    );
    await Promise.all(backgroundWork);

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('does nothing when there is no logged in user', async () => {
    reportLoggedInUserInBackground(
      db,
      'acme.myshopify.com',
      Promise.resolve({ user: null, featurebaseToken: null }),
    );
    await Promise.all(backgroundWork);

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('swallows a failed report so the app load is never affected', async () => {
    fetchMock.mockRejectedValueOnce(new Error('network down'));

    reportLoggedInUserInBackground(
      db,
      'acme.myshopify.com',
      Promise.resolve({ user, featurebaseToken: 'token' }),
    );

    await expect(Promise.all(backgroundWork)).resolves.toBeDefined();
  });
});
