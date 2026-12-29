import { TRPCError } from '@trpc/server';
import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { describe, expect, it } from 'vitest';

import * as customerAccount from './customer-account/procedures';
import * as storefront from './storefront/procedures';

const SECRET_DETAIL = 'Failed query: select owner@example.com';

function failUnexpectedly(): string {
  throw new Error(SECRET_DETAIL);
}

function failAsExpected(): string {
  throw new TRPCError({ code: 'NOT_FOUND', message: 'No such wishlist.' });
}

const storefrontRouter = storefront.router({
  unexpected: storefront.shopperProcedure.query(failUnexpectedly),
  expected: storefront.shopperProcedure.query(failAsExpected),
});
const customerAccountRouter = customerAccount.router({
  unexpected: customerAccount.customerProcedure.query(failUnexpectedly),
  expected: customerAccount.customerProcedure.query(failAsExpected),
});

const context = { shop: 'example.myshopify.com', customerId: '42' };

function callStorefront(path: string) {
  return fetchRequestHandler({
    endpoint: '',
    req: new Request(`https://app.example.com/${path}`),
    router: storefrontRouter,
    createContext: () => context,
  });
}

function callCustomerAccount(path: string) {
  return fetchRequestHandler({
    endpoint: '',
    req: new Request(`https://app.example.com/${path}`),
    router: customerAccountRouter,
    createContext: () => context,
  });
}

describe.each([
  ['storefront', callStorefront],
  ['customer account', callCustomerAccount],
])('%s API errors', (_surface, call) => {
  it('hides the message and stack of an unexpected error', async () => {
    const response = await call('unexpected');
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(body).not.toContain(SECRET_DETAIL);
    expect(JSON.parse(body)).toMatchObject({
      error: { message: 'Something went wrong.', data: { code: 'INTERNAL_SERVER_ERROR' } },
    });
    expect(body).not.toContain('stack');
  });

  it('keeps the message of an expected error, without a stack', async () => {
    const response = await call('expected');
    const body = await response.text();

    expect(response.status).toBe(404);
    expect(JSON.parse(body)).toMatchObject({ error: { message: 'No such wishlist.' } });
    expect(body).not.toContain('stack');
  });
});
