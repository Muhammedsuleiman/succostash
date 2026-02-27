import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { whopSdk } from '@/lib/whop-sdk';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  // Try to detect Whop iframe context and redirect to dashboard
  try {
    const headersList = await headers();
    const rawToken = headersList.get('x-whop-user-token') ?? '';
    const sanitizedToken = rawToken.replace(/[^\x00-\x7F]/g, '');
    const result = await (whopSdk as any).verifyUserToken(
      { 'x-whop-user-token': sanitizedToken } as any
    );
    if (result?.userId) {
      // Try to get the user's company/experience
      const companyId = headersList.get('x-whop-company-id')
        ?? headersList.get('x-whop-experience-id');
      if (companyId) {
        redirect(`/dashboard/${companyId}`);
      }
    }
  } catch {
    // Not inside Whop iframe or token invalid — fall through to landing page
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
      <h1 className="text-2xl font-semibold">
        keepr — Member Churn &amp; Engagement Tracker
      </h1>
      <p className="text-muted-foreground text-center max-w-md">
        This app runs inside Whop. Open it from your Whop community dashboard
        or member experience.
      </p>
      <Link
        href="/dashboard"
        className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:opacity-90"
      >
        Go to Dashboard
      </Link>
    </main>
  );
}
