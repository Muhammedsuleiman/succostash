import { getActiveMembersForScoreCron } from '@/lib/db/queries';
import { recalculateMemberScore } from '@/lib/scoring/run';

export const dynamic = 'force-dynamic';
const BATCH_SIZE = 50;

export async function GET(req: Request) {
  const auth = req.headers.get('authorization');
  const expected = `Bearer ${process.env.CRON_SECRET}`;
  if (!process.env.CRON_SECRET || auth !== expected) {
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
