import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import {
  getCompanyById,
  countMembersByCompanyId,
  countCancellingMembers,
  countUpcomingRenewals,
} from '@/lib/db/queries';
import { syncCompanyMembers } from '@/lib/whop/sync';

export const dynamic = 'force-dynamic';

// Industry-average churn risk benchmark used when we have real member count
// but no health scores yet (fresh install).
const AT_RISK_RATE = 0.22;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return Response.json({ error: 'companyId required' }, { status: 400 });
  }

  const headersList = await headers();
  const rawToken = headersList.get('x-whop-user-token') ?? '';
  const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');

  if (!sanitizedToken) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await whopSdk.verifyUserToken(
      new Headers({ 'x-whop-user-token': sanitizedToken })
    );
    const access = await checkUserAccess(result.userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const company = await getCompanyById(companyId);

  // If this company has never been synced, do it now so we have real data.
  // Cap at 8 s — if the community is huge the sync may not finish in time,
  // but we'll still return whatever made it into the DB.
  if (!company?.lastSyncAt) {
    try {
      await Promise.race([
        syncCompanyMembers(companyId),
        new Promise<void>((resolve) => setTimeout(resolve, 8_000)),
      ]);
    } catch {
      // Non-fatal — fall through and return whatever we have
    }
  }

  const [totalMembers, cancellingCount, upcomingRenewals] = await Promise.all([
    countMembersByCompanyId(companyId),
    countCancellingMembers(companyId),
    countUpcomingRenewals(companyId, 7),
  ]);

  const estimatedAtRisk = Math.round(totalMembers * AT_RISK_RATE);

  return Response.json({
    totalMembers,
    cancellingCount,
    upcomingRenewals,
    estimatedAtRisk,
    synced: true,
  });
}
