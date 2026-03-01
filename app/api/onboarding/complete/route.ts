import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { whopSdk, checkUserAccess } from '@/lib/whop-sdk';
import { getCompanyById, upsertCompany } from '@/lib/db/queries';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const companyId = searchParams.get('companyId');

  if (!companyId) {
    return new Response('companyId required', { status: 400 });
  }

  const headersList = await headers();
  const token = headersList.get('x-whop-user-token');

  if (!token) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const sanitizedToken = token.replace(/[^\x00-\x7F]/g, '');
    const headersWithToken = new Headers();
    headersWithToken.set('x-whop-user-token', sanitizedToken);

    const result = await whopSdk.verifyUserToken(headersWithToken);
    const userId = result.userId;

    const access = await checkUserAccess(userId, companyId);
    if (!access.has_access || access.access_level !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }

    let company = await getCompanyById(companyId);
    if (!company) {
      await upsertCompany({
        id: companyId,
        name: companyId,
        plan: 'free',
        memberLimit: 200,
        onboardingCompleted: true,
      });
    } else {
      await upsertCompany({
        id: companyId,
        name: company.name,
        plan: company.plan,
        memberLimit: company.memberLimit,
        onboardingCompleted: true,
      });
    }

    redirect(`/dashboard/${companyId}`);
  } catch (e) {
    // redirect() throws a NEXT_REDIRECT error — let it propagate
    if (e instanceof Error && e.message === 'NEXT_REDIRECT') throw e;
    // Next.js redirect uses a special error with digest
    if (e && typeof e === 'object' && 'digest' in e) throw e;
    console.error('Onboarding completion error:', e);
    return new Response('Internal Error', { status: 500 });
  }
}
