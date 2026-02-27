import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { getMembersByCompanyId } from '@/lib/db/queries';
import { getHealthScoreByMemberId } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  if (!companyId) {
    return new Response('companyId required', { status: 400 });
  }
  const headersList = await headers();
  try {
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const { userId } = await (whopSdk as any).verifyUserToken(
      { 'x-whop-user-token': sanitizedToken } as any
    );
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }
  const members = await getMembersByCompanyId(companyId);
  const rows: string[][] = [
    ['Name', 'Email', 'Score', 'Tier', 'Tenure Days', 'Renewal Date'],
  ];
  for (const m of members) {
    const health = await getHealthScoreByMemberId(m.id);
    rows.push([
      m.name ?? m.username ?? '',
      m.email ?? '',
      String(health?.score ?? ''),
      health?.tier ?? '',
      String(m.tenureDays),
      m.renewalDate?.toISOString() ?? '',
    ]);
  }
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="member-scores-${companyId}.csv"`,
    },
  });
}
