import { NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { updateMember, getMemberById } from '@/lib/db/queries';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;

  const member = await getMemberById(memberId);
  if (!member) {
    return Response.json({ error: 'Member not found' }, { status: 404 });
  }

  // Auth check — verify caller is admin of this member's company
  const headersList = await headers();
  const rawToken = headersList.get('x-whop-user-token') ?? '';
  if (!rawToken) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const { userId } = await whopSdk.verifyUserToken(headersWithToken);
    const access = await checkUserAccess(userId, member.companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();

  const allowed: Record<string, unknown> = {};
  if (typeof body.creatorNote === 'string') allowed.creatorNote = body.creatorNote;
  if (typeof body.manualOverride === 'boolean') allowed.manualOverride = body.manualOverride;
  if (typeof body.status === 'string' && ['active', 'flagged', 'managed'].includes(body.status)) {
    allowed.status = body.status;
  }

  if (Object.keys(allowed).length === 0) {
    return Response.json({ error: 'No valid fields to update' }, { status: 400 });
  }

  const updated = await updateMember(memberId, allowed as any);
  return Response.json({ member: updated });
}
