import {
  getMemberByWhopUserAndCompany,
  upsertMember,
  updateMember,
  getCompanyById,
  upsertCompany,
  insertActivityEvent,
  insertAlert,
} from '@/lib/db/queries';
import { PLANS } from '@/lib/plans';
import { recalculateMemberScore } from '@/lib/scoring/run';
import { syncCompanyMembers } from './sync';

export async function processWebhookEvent(event: Record<string, unknown>): Promise<void> {
  const type = event.type as string;
  const data = (event.data ?? event) as Record<string, unknown>;
  const membership = (data.object ?? data.membership ?? data) as Record<string, unknown>;
  const companyId = (membership.company_id ?? membership.companyId ?? data.company_id) as string | undefined;
  const userId = (membership.user_id ?? membership.userId ?? data.user_id) as string | undefined;
  const membershipId = (membership.id ?? data.membership_id) as string | undefined;

  if (type === 'membership.went_valid') {
    if (companyId) {
      const company = await getCompanyById(companyId);
      if (!company) {
        await upsertCompany({ id: companyId, name: String(companyId ?? ''), plan: 'free', memberLimit: PLANS.free.limit });
      }
      await syncCompanyMembers(companyId);
    }
    if (userId && companyId && membershipId) {
      const member = await getMemberByWhopUserAndCompany(userId, companyId);
      if (member) {
        await insertActivityEvent({
          memberId: member.id,
          companyId,
          eventType: 'membership.went_valid',
          eventSource: 'whop_webhook',
          metadata: data,
          occurredAt: new Date(),
        });
        await recalculateMemberScore(member.id);
      }
    }
    return;
  }

  if (type === 'membership.went_invalid') {
    if (userId && companyId) {
      const member = await getMemberByWhopUserAndCompany(userId, companyId);
      if (member) {
        await updateMember(member.id, { status: 'cancelled', cancelledAt: new Date() });
        await insertActivityEvent({
          memberId: member.id,
          companyId,
          eventType: 'membership.went_invalid',
          eventSource: 'whop_webhook',
          metadata: data,
          occurredAt: new Date(),
        });
      }
    }
    return;
  }

  if (type === 'membership.cancel_at_period_end_changed') {
    const cancelAtPeriodEnd = !!(membership.cancel_at_period_end ?? data.cancel_at_period_end);
    if (userId && companyId) {
      const member = await getMemberByWhopUserAndCompany(userId, companyId);
      if (member) {
        await updateMember(member.id, { cancelAtPeriodEnd });
        await insertActivityEvent({
          memberId: member.id,
          companyId,
          eventType: 'membership.cancel_at_period_end_changed',
          eventSource: 'whop_webhook',
          metadata: data,
          occurredAt: new Date(),
        });
        await recalculateMemberScore(member.id);
        if (cancelAtPeriodEnd) {
          await insertAlert({
            memberId: member.id,
            companyId,
            alertType: 'cancel_at_period_end',
            message: 'Member set to cancel at period end',
          });
        }
      }
    }
    return;
  }

  if (type === 'payment.succeeded' || type === 'payment.failed' || type === 'payment.pending') {
    const pay = (data.object ?? data.payment ?? data) as Record<string, unknown>;
    const payUserId = (pay.user_id ?? pay.userId ?? membership?.user_id) as string | undefined;
    const payCompanyId = (pay.company_id ?? pay.companyId ?? companyId) as string | undefined;
    if (payUserId && payCompanyId) {
      const member = await getMemberByWhopUserAndCompany(payUserId, payCompanyId);
      if (member) {
        await insertActivityEvent({
          memberId: member.id,
          companyId: payCompanyId,
          eventType: type,
          eventSource: 'whop_webhook',
          metadata: data,
          occurredAt: new Date(),
        });
        await recalculateMemberScore(member.id);
        if (type === 'payment.failed') {
          await insertAlert({
            memberId: member.id,
            companyId: payCompanyId,
            alertType: 'payment_failed',
            message: 'Payment failed',
          });
        }
      }
    }
  }
}
