/**
 * Email notifications via the Resend HTTP API.
 *
 * Required env var:
 *   RESEND_API_KEY  — get one at https://resend.com (free tier: 3,000 emails/month)
 *
 * Optional env var:
 *   EMAIL_FROM  — e.g. "keepr <alerts@yourdomain.com>"
 *                Defaults to Resend's shared test sender (onboarding@resend.dev).
 *                Must be a verified domain in production.
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY ?? '';
const FROM_EMAIL = process.env.EMAIL_FROM ?? 'keepr <onboarding@resend.dev>';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://keepr.so';

const ALERT_LABELS: Record<string, string> = {
  payment_failed:           'Payment failed',
  payment_past_due:         'Payment past due',
  cancel_at_period_end:     'Cancellation scheduled',
  membership_cancelled:     'Membership cancelled',
  tier_change:              'Health tier changed',
  automation:               'Automation triggered',
  low_health:               'Low health score',
  inactive:                 'No recent activity',
};

function formatAlertLabel(type: string): string {
  return ALERT_LABELS[type] ?? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export interface AlertEmailData {
  toEmail: string;
  alertType: string;
  message: string;
  memberName: string | null;
  memberEmail: string | null;
  memberId: string;
  companyId: string;
  fromTier?: string | null;
  toTier?: string | null;
}

export async function sendAlertEmail(data: AlertEmailData): Promise<void> {
  if (!RESEND_API_KEY) {
    console.warn('[Email] RESEND_API_KEY is not set — skipping email notification');
    return;
  }

  const label = formatAlertLabel(data.alertType);
  const memberDisplay = data.memberName ?? data.memberEmail ?? 'A member';
  const memberUrl = `${APP_URL}/dashboard/${data.companyId}/members/${data.memberId}`;

  const tierLine =
    data.fromTier && data.toTier
      ? `<p style="margin:0 0 12px;color:#6b7280;font-size:14px;">
           Tier change: <strong>${data.fromTier.replace('_', ' ')}</strong>
           → <strong>${data.toTier.replace('_', ' ')}</strong>
         </p>`
      : '';

  const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f9fafb;margin:0;padding:24px;">
  <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;border:1px solid #e5e7eb;overflow:hidden;">
    <div style="background:#18181b;padding:16px 24px;display:flex;align-items:center;gap:8px;">
      <span style="color:#fff;font-weight:700;font-size:15px;letter-spacing:-0.3px;">keepr</span>
    </div>
    <div style="padding:24px;">
      <p style="margin:0 0 4px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;color:#6b7280;">Alert</p>
      <h1 style="margin:0 0 16px;font-size:20px;font-weight:700;color:#111827;">${label}</h1>
      <p style="margin:0 0 12px;color:#374151;font-size:15px;">${data.message}</p>
      ${tierLine}
      <p style="margin:0 0 20px;color:#6b7280;font-size:14px;">Member: <strong style="color:#111827;">${memberDisplay}</strong></p>
      <a href="${memberUrl}"
         style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-size:14px;font-weight:600;">
        View member →
      </a>
    </div>
    <div style="padding:16px 24px;border-top:1px solid #f3f4f6;">
      <p style="margin:0;font-size:12px;color:#9ca3af;">
        This alert was sent by keepr because you added your email to notification settings.
      </p>
    </div>
  </div>
</body>
</html>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: FROM_EMAIL,
        to: [data.toEmail],
        subject: `keepr: ${label} — ${memberDisplay}`,
        html,
      }),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => '');
      console.error(`[Email] Resend API error ${res.status}:`, err);
    }
  } catch (err) {
    console.error('[Email] Failed to send alert email:', err);
  }
}
