export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  from?: string;
}): Promise<{ success: boolean; error?: string }> {
  // Email sending is disabled. This is a no-op stub.
  return {
    success: false,
    error: 'Email sending is disabled in this deployment.',
  };
}

export function renderReengagementBody(params: {
  memberName: string;
  score: number;
  customBody?: string;
}): string {
  const { memberName, score, customBody } = params;
  const defaultBody = `
    <p>Hi ${memberName},</p>
    <p>We noticed you haven't been as active lately. We'd love to help you get the most out of your membership.</p>
    <p>Reply to this email if there's anything we can do for you.</p>
    <p>— The Team</p>
    <p style="color:#6b7280;font-size:12px;">You received this because your engagement score (${score}) triggered a re-engagement email. You can unsubscribe from these in your account settings.</p>
  `;
  if (!customBody) return defaultBody;
  return customBody
    .replace(/\{\{member_name\}\}/gi, memberName)
    .replace(/\{\{score\}\}/g, String(score));
}
