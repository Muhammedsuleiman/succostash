import { headers } from 'next/headers';
import { whopSdk } from '@/lib/whop-sdk';
import { db } from '@/lib/db/index';
import { automations } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ companyId: string; id: string }> }
) {
  const { companyId, id } = await params;
  const headersList = await headers();
  try {
    const { userId } = await (whopSdk as any).verifyUserToken(headersList);
    const access = await (whopSdk as any).users?.checkAccess?.(companyId, { id: userId });
    if (access?.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    const body = await req.json();
    await db
      .update(automations)
      .set({
        name: body.name ?? undefined,
        isActive: body.isActive ?? undefined,
      })
      .where(and(eq(automations.id, id), eq(automations.companyId, companyId)));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ companyId: string; id: string }> }
) {
  const { companyId, id } = await params;
  const headersList = await headers();
  try {
    const { userId } = await (whopSdk as any).verifyUserToken(headersList);
    const access = await (whopSdk as any).users?.checkAccess?.(companyId, { id: userId });
    if (access?.access_level !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    await db
      .delete(automations)
      .where(and(eq(automations.id, id), eq(automations.companyId, companyId)));
    return Response.json({ ok: true });
  } catch {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
}
