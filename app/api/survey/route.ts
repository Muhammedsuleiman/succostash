import { headers } from 'next/headers';
import { whopSdk } from '@/lib/whop-sdk';
import { getMemberById } from '@/lib/db/queries';
import { upsertSurveyResponse } from '@/lib/db/queries';
import { recalculateMemberScore } from '@/lib/scoring/run';

export const dynamic = 'force-dynamic';

// This endpoint is intentionally accessible to any authenticated Whop user —
// it is the member-facing survey submission, not a creator/admin action.
// Auth is: valid Whop token + memberId must belong to the given companyId.
export async function POST(req: Request) {
  const headersList = await headers();
  try {
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    await (whopSdk as any).verifyUserToken(
      { 'x-whop-user-token': sanitizedToken } as any
    );
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const body = await req.json();
  const { memberId, companyId, score } = body;
  if (!memberId || !companyId || typeof score !== 'number' || score < 1 || score > 5) {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  const member = await getMemberById(memberId);
  if (!member || member.companyId !== companyId) {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }
  await upsertSurveyResponse(memberId, companyId, score);
  await recalculateMemberScore(memberId);
  return Response.json({ ok: true });
}
