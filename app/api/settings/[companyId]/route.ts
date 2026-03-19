import { NextRequest } from 'next/server';
import { headers } from 'next/headers';
import { getCompanyById } from '@/lib/db/queries';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { db } from '@/lib/db/index';
import { companies } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ companyId: string }> }
) {
  const { companyId } = await params;

  // Auth check
  const headersList = await headers();
  const rawToken = headersList.get('x-whop-user-token') ?? '';
  if (!rawToken) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);
    const { userId } = await whopSdk.verifyUserToken(headersWithToken);
    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();

  const company = await getCompanyById(companyId);
  if (!company) {
    return Response.json({ error: 'Company not found' }, { status: 404 });
  }

  const currentSettings = (company.settings as Record<string, unknown>) ?? {};
  const updatedSettings = { ...currentSettings };

  if (typeof body.notificationEmail === 'string') {
    const trimmed = body.notificationEmail.trim();
    if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return Response.json({ error: 'Invalid email address' }, { status: 400 });
    }
    updatedSettings.notificationEmail = trimmed;
  }

  await db
    .update(companies)
    .set({ settings: updatedSettings })
    .where(eq(companies.id, companyId));

  return Response.json({ ok: true, settings: updatedSettings });
}
