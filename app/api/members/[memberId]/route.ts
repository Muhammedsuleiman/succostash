import { NextRequest } from 'next/server';
import { updateMember, getMemberById } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ memberId: string }> }
) {
  const { memberId } = await params;
  const body = await req.json();

  const member = await getMemberById(memberId);
  if (!member) {
    return Response.json({ error: 'Member not found' }, { status: 404 });
  }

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
