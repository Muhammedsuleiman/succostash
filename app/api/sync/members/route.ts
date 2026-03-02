import { headers } from 'next/headers';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { syncCompanyMembers } from '@/lib/whop/sync';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const headersList = await headers();
  const rawToken = headersList.get('x-whop-user-token') ?? '';
  if (!rawToken) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let userId: string;
  try {
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const result = await whopSdk.verifyUserToken(headersWithToken);
    userId = result.userId;
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const companyId = (body.companyId ?? body.company_id) as string | undefined;
  if (!companyId) {
    return Response.json({ error: 'companyId required' }, { status: 400 });
  }

  try {
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Admin access required' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Failed to verify access' }, { status: 403 });
  }

  try {
    await syncCompanyMembers(companyId);
    return Response.json({ ok: true });
  } catch (e) {
    console.error('[Sync] Failed:', e);
    return Response.json({ error: 'Sync failed' }, { status: 500 });
  }
}
