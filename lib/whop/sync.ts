import { whopSdk } from '@/lib/whop-sdk';
import { PLANS } from '@/lib/plans';
import {
  upsertMember,
  upsertCompany,
  updateCompanyLastSync,
  getCompanyById,
} from '@/lib/db/queries';

const FETCH_TIMEOUT_MS = 10_000;
const MAX_RETRIES = 3;
const UPSERT_BATCH_SIZE = 20;

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const timeout = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Request timed out')), FETCH_TIMEOUT_MS)
      );
      return await Promise.race([fn(), timeout]);
    } catch (err) {
      if (attempt === MAX_RETRIES) {
        console.error(`[Sync] ${label} failed after ${MAX_RETRIES} retries:`, err);
        throw err;
      }
      const delay = Math.pow(2, attempt) * 1000;
      console.warn(`[Sync] ${label} attempt ${attempt + 1} failed, retrying in ${delay}ms:`, err);
      await new Promise(r => setTimeout(r, delay));
    }
  }
  throw new Error('Unreachable');
}

export async function syncCompanyMembers(companyId: string): Promise<void> {
  let company = await getCompanyById(companyId);
  if (!company) {
    await upsertCompany({
      id: companyId,
      name: companyId,
      plan: 'free',
      memberLimit: PLANS.free.limit,
    });
    company = await getCompanyById(companyId);
    if (!company) {
      throw new Error(`[Sync] Failed to create company record for ${companyId}`);
    }
  }
  const sdk = whopSdk as any;
  // @whop/api SDK exposes memberships under sdk.memberships.list().
  // Fall back to the top-level sdk.listMemberships() used in older SDK builds.
  const listMethod: ((args: Record<string, unknown>) => Promise<unknown>) | undefined =
    sdk.memberships?.list?.bind(sdk.memberships) ?? sdk.listMemberships?.bind(sdk);
  if (!listMethod) {
    console.error('[Sync] No memberships.list method found on Whop SDK — skipping sync');
    return;
  }
  let cursor: string | undefined;
  do {
    const list: any = await withRetry(
      () => listMethod({ company_id: companyId, cursor, limit: 25 }),
      `fetch memberships (cursor=${cursor ?? 'start'})`
    );
    const data: any[] = list.data ?? list.memberships ?? [];
    const nextCursor = list.next_cursor ?? list.nextCursor;

    for (let i = 0; i < data.length; i += UPSERT_BATCH_SIZE) {
      const chunk = data.slice(i, i + UPSERT_BATCH_SIZE);
      await Promise.all(
        chunk.map((m: any) => {
          const userId = m.user_id ?? m.userId ?? m.whop_user_id;
          const membershipId = m.id ?? m.membership_id;
          const planId = m.plan_id ?? m.whop_plan_id;
          const status = m.status ?? 'active';
          const validFrom = m.valid_from ?? m.validFrom ?? m.started_at;
          const validTo = m.valid_to ?? m.validTo ?? m.renewal_date;
          const joinedAt = validFrom ? new Date(validFrom) : new Date();
          const renewalDate = validTo ? new Date(validTo) : undefined;
          const cancelAtPeriodEnd = m.cancel_at_period_end ?? m.cancelAtPeriodEnd ?? false;
          return upsertMember({
            companyId,
            whopUserId: userId,
            whopMembershipId: membershipId,
            whopPlanId: planId,
            username: m.username ?? undefined,
            email: m.email ?? undefined,
            name: m.name ?? undefined,
            status: status === 'valid' || status === 'active' ? 'active' : 'cancelled',
            joinedAt,
            renewalDate,
            cancelAtPeriodEnd,
            tenureDays: Math.max(0, Math.floor((Date.now() - joinedAt.getTime()) / 86400000)),
          });
        })
      );
    }

    cursor = nextCursor;
  } while (cursor);
  await updateCompanyLastSync(companyId!);
}
