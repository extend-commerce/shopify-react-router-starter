import { type Database } from 'app/db.server';
import { getLogger } from 'app/lib/logger';
import { getShop } from 'app/server/shop.server';
import { type PrepareUserInfoResult, type User } from 'app/server/user.server';
import { waitUntil } from 'cloudflare:workers';

const logger = getLogger(['app']);

export type ReportOutcome = 'reported' | 'skipped';

// The report is best effort: a stalled worker must not leave requests piling up behind app loads.
const REPORT_TIMEOUT_MS = 5000;

/**
 * Tells the shopify-apps-notifications worker who has the app open, so its Chat alerts can name a
 * person and not only a store (ENG-2522). Shopify names nobody on an install, so the first user
 * to open the app is the closest thing to the installer. The worker decides what is new.
 *
 * @returns `'skipped'` when the notifications env is not set or the Shop row does not exist yet.
 * @throws If the worker cannot be reached or rejects the report.
 */
export async function reportLoggedInUser(
  db: Database,
  shopDomain: string,
  user: User,
): Promise<ReportOutcome> {
  const url = process.env.NOTIFICATIONS_SHOP_EMAIL_URL;
  const token = process.env.NOTIFICATIONS_INGEST_TOKEN;
  if (!url || !token) return 'skipped';

  const shop = await getShop(db, shopDomain);
  if (!shop) return 'skipped';

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    signal: AbortSignal.timeout(REPORT_TIMEOUT_MS),
    body: JSON.stringify({
      shopDomain: shop.myshopifyDomain,
      shopId: shop.id.toString(),
      email: shop.email,
      user: {
        name: `${user.first_name} ${user.last_name}`.trim(),
        email: user.email,
        accountOwner: user.account_owner,
        collaborator: user.collaborator,
        emailVerified: user.email_verified,
      },
    }),
  });
  if (!response.ok) {
    throw new Error(`Failed to report the logged in user for ${shopDomain}`, {
      cause: await response.text(),
    });
  }

  return 'reported';
}

/**
 * Reports the logged in user after the response has been sent. Never throws and never delays the
 * app load: a failed report is logged and dropped, because the next app load sends it again.
 */
export function reportLoggedInUserInBackground(
  db: Database,
  shopDomain: string,
  userInfo: Promise<PrepareUserInfoResult>,
): void {
  waitUntil(
    userInfo
      .then(({ user }) => (user ? reportLoggedInUser(db, shopDomain, user) : 'skipped'))
      .catch((error: unknown) => {
        logger.error('Failed to report the logged in user', { shop: shopDomain, error });
      }),
  );
}
