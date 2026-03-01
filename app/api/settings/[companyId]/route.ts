import { NextRequest } from 'next/server';
import { getCompanyById } from '@/lib/db/queries';
import { db } from '@/lib/db/index';
import { companies } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;
  const body = await req.json();

  const company = await getCompanyById(companyId);
  if (!company) {
    return Response.json({ error: 'Company not found' }, { status: 404 });
  }

  const currentSettings = (company.settings as Record<string, unknown>) ?? {};
  const updatedSettings = { ...currentSettings };

  if (typeof body.notificationEmail === 'string') {
    updatedSettings.notificationEmail = body.notificationEmail;
  }

  await db
    .update(companies)
    .set({ settings: updatedSettings })
    .where(eq(companies.id, companyId));

  return Response.json({ ok: true, settings: updatedSettings });
}
