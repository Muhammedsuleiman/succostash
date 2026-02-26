import { headers } from 'next/headers';
import { whopSdk } from '@/lib/whop-sdk';
import { markAlertsReadByCompanyId } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');
  if (!companyId) {
    return Response.json({ error: 'companyId required' }, { status: 400 });
  }
  const headersList = await headers();
  try {
    const { userId } = await (whopSdk as any).verifyUserToken(headersList);
    const access = await (whopSdk as any).users?.checkAccess?.(companyId, { id: userId });
    if (access?.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    await markAlertsReadByCompanyId(companyId);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
