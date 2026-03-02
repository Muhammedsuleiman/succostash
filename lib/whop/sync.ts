import { whopSdk } from '@/lib/whop-sdk';
import { PLANS } from '@/lib/plans';
import {
  upsertMember,
  upsertCompany,
  updateCompanyLastSync,
  getCompanyById,
} from '@/lib/db/queries';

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
  }
  const sdk = whopSdk as any;
  const listMethod = sdk.memberships?.list ?? sdk.listMemberships;
  if (!listMethod) {
    return;
  }
  let cursor: string | undefined;
  do {
    const list = await listMethod({ company_id: companyId, cursor, limit: 25 }).catch((err: unknown) => {
      console.error('[Sync] Failed to fetch memberships:', err);
      return { data: [], next_cursor: undefined };
    });
    const data = list.data ?? list.memberships ?? [];
    const nextCursor = list.next_cursor ?? list.nextCursor;
    for (const m of data) {
      const membership = m as any;
      const userId = membership.user_id ?? membership.userId ?? membership.whop_user_id;
      const membershipId = membership.id ?? membership.membership_id;
      const planId = membership.plan_id ?? membership.whop_plan_id;
      const status = membership.status ?? 'active';
      const validFrom = membership.valid_from ?? membership.validFrom ?? membership.started_at;
      const validTo = membership.valid_to ?? membership.validTo ?? membership.renewal_date;
      const joinedAt = validFrom ? new Date(validFrom) : new Date();
      const renewalDate = validTo ? new Date(validTo) : undefined;
      const cancelAtPeriodEnd = membership.cancel_at_period_end ?? membership.cancelAtPeriodEnd ?? false;
      await upsertMember({
        companyId,
        whopUserId: userId,
        whopMembershipId: membershipId,
        whopPlanId: planId,
        username: membership.username ?? undefined,
        email: membership.email ?? undefined,
        name: membership.name ?? undefined,
        status: status === 'valid' || status === 'active' ? 'active' : 'cancelled',
        joinedAt,
        renewalDate,
        cancelAtPeriodEnd,
        tenureDays: Math.max(0, Math.floor((Date.now() - joinedAt.getTime()) / 86400000)),
      });
    }
    cursor = nextCursor;
  } while (cursor);
  await updateCompanyLastSync(companyId!);
}
