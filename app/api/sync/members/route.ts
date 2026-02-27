import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { getCompanyById } from '@/lib/db/queries';
import { syncCompanyMembers } from '@/lib/whop/sync';

export const dynamic = 'force-dynamic';
export async function POST(req: Request) {
  const headersList = await headers();
  try {
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const { userId } = await (whopSdk as any).verifyUserToken(
      { 'x-whop-user-token': sanitizedToken } as any
    );
    const body = await req.json().catch(() => ({}));
    const companyId = (body.companyId ?? body.company_id) as string | undefined;
    if (!companyId) {
      return Response.json({ error: 'companyId required' }, { status: 400 });
    }
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }
    await syncCompanyMembers(companyId);
    return Response.json({ ok: true });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
