/**
 * Central alert creation — inserts the alert into the DB and fires an email
 * notification to the company's configured notification email (if set).
 *
 * Use this everywhere instead of calling insertAlert directly.
 */

import { insertAlert, getCompanyById, getMemberById } from '@/lib/db/queries';
import { sendAlertEmail } from '@/lib/email';
import { PLANS, type PlanKey } from '@/lib/plans';

interface AlertData {
  memberId: string;
  companyId: string;
  alertType: string;
  message: string;
  fromTier?: string;
  toTier?: string;
}

export async function createAlert(data: AlertData) {
  // 1. Persist the alert (existing behaviour — unchanged)
  const alert = await insertAlert(data);

  // 2. Fire email notification in the background — never block the caller
  sendEmailForAlert(data).catch((err) =>
    console.error('[notifications] email notification failed:', err)
  );

  return alert;
}

async function sendEmailForAlert(data: AlertData): Promise<void> {
  const company = await getCompanyById(data.companyId);
  const plan = (company?.plan ?? 'free') as PlanKey;
  if (!PLANS[plan].emailNotifications) return; // email notifications require Growth+

  const settings = (company?.settings as Record<string, unknown>) ?? {};
  const notificationEmail = settings.notificationEmail as string | undefined;

  if (!notificationEmail) return; // creator hasn't configured an email

  const member = await getMemberById(data.memberId);

  await sendAlertEmail({
    toEmail: notificationEmail,
    alertType: data.alertType,
    message: data.message,
    memberName: member?.name ?? null,
    memberEmail: member?.email ?? null,
    memberId: data.memberId,
    companyId: data.companyId,
    fromTier: data.fromTier,
    toTier: data.toTier,
  });
}
