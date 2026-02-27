import { getActiveMembersForScoreCron } from '@/lib/db/queries';
import { recalculateMemberScore } from '@/lib/scoring/run';

const HARDCODED_CRON_SECRET = '34e48bd77d2ce30e7790d2b9c9cc427e106509def6a1f59a348fbddfa7867fa1';

export const dynamic = 'force-dynamic';
const BATCH_SIZE = 50;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  const expected = `Bearer ${HARDCODED_CRON_SECRET}`;
  if (auth !== expected) {
    return new Response('Unauthorized', { status: 401 });
  }
  let processed = 0;
  let errors = 0;
  let offset = 0;
  let batch: Awaited<ReturnType<typeof getActiveMembersForScoreCron>>;
  do {
    batch = await getActiveMembersForScoreCron(BATCH_SIZE, offset);
    const results = await Promise.allSettled(
      batch.map((m) => recalculateMemberScore(m.id))
    );
    processed += batch.length;
    errors += results.filter((r) => r.status === 'rejected').length;
    offset += BATCH_SIZE;
  } while (batch.length === BATCH_SIZE);
  return Response.json({ processed, errors });
}
