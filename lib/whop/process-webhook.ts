import {
  getMemberByWhopUserAndCompany,
  updateMember,
  getCompanyById,
  upsertCompany,
  insertActivityEvent,
  updateCompanySubscriptionStatus,
} from '@/lib/db/queries';
import { createAlert } from '@/lib/notifications';
import { PLANS } from '@/lib/plans';
import { PLAN_IDS } from '@/lib/whop-sdk';
import { recalculateMemberScore } from '@/lib/scoring/run';
import { syncCompanyMembers } from './sync';

// Plan IDs that belong to keepr itself (not community member plans)
const KEEPR_PLAN_IDS = new Set(Object.values(PLAN_IDS));

/** Ensure company exists in the DB before processing events. */
async function ensureCompany(companyId: string): Promise<void> {
  const company = await getCompanyById(companyId);
  if (!company) {
    await upsertCompany({ id: companyId, name: String(companyId), plan: 'free', memberLimit: PLANS.free.limit });
  }
}

/**
 * Resolve a member from the DB by Whop user + company.
 * If not found, triggers a full sync from the Whop API so the member
 * gets created, then retries the lookup.
 */
async function resolveOrSyncMember(userId: string, companyId: string) {
  let member = await getMemberByWhopUserAndCompany(userId, companyId);
  if (!member) {
    console.log(`[Webhook] Member not found locally (user=${userId}, company=${companyId}). Syncing...`);
    await syncCompanyMembers(companyId);
    member = await getMemberByWhopUserAndCompany(userId, companyId);
  }
  return member;
}

export async function processWebhookEvent(event: Record<string, unknown>): Promise<void> {
  const type = event.type as string;
  const data = (event.data ?? event) as Record<string, unknown>;
  const membership = (data.object ?? data.membership ?? data) as Record<string, unknown>;
  const companyId = (membership.company_id ?? membership.companyId ?? data.company_id) as string | undefined;
  const userId = (membership.user_id ?? membership.userId ?? data.user_id) as string | undefined;

  if (type === 'membership.went_valid') {
    if (companyId) {
      await ensureCompany(companyId);
      await syncCompanyMembers(companyId);
    }
    if (userId && companyId) {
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
    if (companyId) {
      await ensureCompany(companyId);
      // Sync to update the full roster (marks cancelled members)
      await syncCompanyMembers(companyId);
    }
    if (userId && companyId) {
      const member = await resolveOrSyncMember(userId, companyId);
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
        await recalculateMemberScore(member.id);
      }
    }
    return;
  }

  if (type === 'membership.cancel_at_period_end_changed') {
    const cancelAtPeriodEnd = !!(membership.cancel_at_period_end ?? data.cancel_at_period_end);
    if (userId && companyId) {
      await ensureCompany(companyId);
      const member = await resolveOrSyncMember(userId, companyId);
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
          await createAlert({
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

  // ── Whop API v5 invoice events (preferred over payment.* events) ────────
  // invoice.past_due fires when a renewal fails and the 5-day grace period
  // begins. invoice.paid fires when payment is collected (new or recovery).
  if (type === 'invoice.past_due' || type === 'invoice.paid') {
    const invoice = (data.object ?? data.invoice ?? data) as Record<string, unknown>;
    const invoiceCompanyId = (invoice.company_id ?? invoice.companyId ?? data.company_id) as string | undefined;
    const membershipPlanId = (invoice.plan_id ?? invoice.planId) as string | undefined;

    if (invoiceCompanyId && membershipPlanId && KEEPR_PLAN_IDS.has(membershipPlanId)) {
      // This invoice is for the seller's keepr subscription
      const company = await getCompanyById(invoiceCompanyId);
      if (company) {
        if (type === 'invoice.paid') {
          await updateCompanySubscriptionStatus(invoiceCompanyId, 'active');
        } else {
          // invoice.past_due — grace period starts; Whop retries for 5 days.
          // Seller keeps iframe access during this window.
          await updateCompanySubscriptionStatus(invoiceCompanyId, 'past_due');
        }
      }
    }
    return;
  }

  // ── Legacy payment events (pre-v5 or pass-through) ───────────────────────
  if (type === 'payment.succeeded' || type === 'payment.failed' || type === 'payment.pending') {
    const pay = (data.object ?? data.payment ?? data) as Record<string, unknown>;
    const payUserId = (pay.user_id ?? pay.userId ?? membership?.user_id) as string | undefined;
    const payCompanyId = (pay.company_id ?? pay.companyId ?? companyId) as string | undefined;
    const planId = (pay.plan_id ?? pay.planId) as string | undefined;

    // If the payment is for a keepr plan (seller paying for keepr), update
    // the company subscription status rather than processing it as a member event.
    if (payCompanyId && planId && KEEPR_PLAN_IDS.has(planId)) {
      const company = await getCompanyById(payCompanyId);
      if (company) {
        if (type === 'payment.succeeded') {
          await updateCompanySubscriptionStatus(payCompanyId, 'active');
        } else if (type === 'payment.failed') {
          await updateCompanySubscriptionStatus(payCompanyId, 'past_due');
        }
      }
      return;
    }

    if (payUserId && payCompanyId) {
      await ensureCompany(payCompanyId);
      const member = await resolveOrSyncMember(payUserId, payCompanyId);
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
          await createAlert({
            memberId: member.id,
            companyId: payCompanyId,
            alertType: 'payment_failed',
            message: 'Payment failed',
          });
        }
      }
    }
    return;
  }

  // Unrecognised event — log so we can detect gaps in coverage.
  console.warn(`[Webhook] Unhandled event type: "${type}"`, { data });
}
