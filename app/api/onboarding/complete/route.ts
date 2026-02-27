import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { whopSdk } from '@/lib/whop-sdk';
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

    const accessResponse = await fetch(
      `https://api.whop.com/api/v1/users/${userId}/access/${companyId}`,
      {
        headers: {
          'Authorization': `Bearer ${'apik_CMu8AWIZEnrP3_A2027722_C_78d57c085fc69ffb1d5865edf1ac45fc06806d0bb00a5605c65b7c4160d275'}`,
        },
      }
    );
    const access = await accessResponse.json();
    
    if (!access.has_access || access.access_level !== 'admin') {
      return new Response('Forbidden', { status: 403 });
    }

    let company = await getCompanyById(companyId);
    if (!company) {
      await upsertCompany({
        id: companyId,
        name: companyId,
        plan: 'free',
        memberLimit: 30,
      });
    }

    await upsertCompany({
      id: companyId,
      name: companyId,
      plan: 'free',
      memberLimit: 30,
      onboardingCompleted: true,
    } as any);

    redirect(`/dashboard/${companyId}`);
  } catch (e) {
    console.error('Onboarding completion error:', e);
    return new Response('Internal Error', { status: 500 });
  }
}
