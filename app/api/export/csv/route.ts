import { headers } from 'next/headers';
import { inArray } from 'drizzle-orm';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { getMembersByCompanyId, getCompanyById } from '@/lib/db/queries';
import { db } from '@/lib/db/index';
import { healthScores } from '@/lib/db/schema';
import { PLANS, type PlanKey } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  if (!companyId) {
    return Response.json({ error: 'companyId required' }, { status: 400 });
  }

  const headersList = await headers();
  try {
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const { userId } = await whopSdk.verifyUserToken(headersWithToken);
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const company = await getCompanyById(companyId);
  const plan = (company?.plan ?? 'free') as PlanKey;
  if (!PLANS[plan].csvExport) {
    return Response.json(
      { error: 'CSV export is available on the Growth plan and above. Upgrade to export your member data.' },
      { status: 402 }
    );
  }

  const members = await getMembersByCompanyId(companyId);

  // Batch fetch all health scores in a single query (fixes N+1)
  const memberIds = members.map((m) => m.id);
  const scores =
    memberIds.length > 0
      ? await db.select().from(healthScores).where(inArray(healthScores.memberId, memberIds))
      : [];
  const scoreByMember = Object.fromEntries(scores.map((s) => [s.memberId, s]));

  const rows: string[][] = [
    ['Name', 'Email', 'Score', 'Tier', 'Tenure Days', 'Renewal Date'],
  ];
  for (const m of members) {
    const health = scoreByMember[m.id];
    rows.push([
      m.name ?? m.username ?? '',
      m.email ?? '',
      String(health?.score ?? ''),
      health?.tier ?? '',
      String(m.tenureDays),
      m.renewalDate?.toISOString() ?? '',
    ]);
  }

  const csv = rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="member-scores-${companyId}.csv"`,
    },
  });
}
