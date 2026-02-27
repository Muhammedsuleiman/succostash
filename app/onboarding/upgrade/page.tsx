import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { checkUserAccess } from '@/lib/whop-sdk';
import { getCompanyById, upsertCompany } from '@/lib/db/queries';

const plans = [
  {
    name: 'Free',
    price: '$0',
    description: 'For testing and small communities',
    features: ['Up to 30 members', 'Basic health scores', 'Email support'],
    cta: 'Start Free',
    popular: false,
  },
  {
    name: 'Pro',
    price: '$19',
    period: '/month',
    description: 'For growing businesses',
    features: ['Unlimited members', 'Advanced analytics', 'Automations', 'Priority support'],
    cta: 'Start Pro Trial',
    popular: true,
  },
];

export default async function UpgradePage() {
  const headersList = await headers();
  const token = headersList.get('x-whop-user-token');
  
  if (!token) {
    redirect('/onboarding/welcome');
  }

  const sanitizedToken = token.replace(/[^\x00-\x7F]/g, '');
  const headersWithToken = new Headers();
  headersWithToken.set('x-whop-user-token', sanitizedToken);
  
  let userId: string;
  try {
    const result = await (await import('@/lib/whop-sdk')).whopSdk.verifyUserToken(headersWithToken);
    userId = result.userId;
  } catch {
    redirect('/onboarding/welcome');
  }

  const companyId = headersList.get('x-whop-company-id');
  if (!companyId) {
    return (
      <main className="min-h-screen flex items-center justify-center p-8">
        <p className="text-muted-foreground">No company found. Please access from Whop dashboard.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-background to-background/80">
      <div className="max-w-3xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold tracking-tight">Choose your plan</h1>
          <p className="text-muted-foreground">
            Start free and upgrade when you're ready to scale
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {plans.map((plan) => (
            <Card key={plan.name} className={plan.popular ? 'border-primary shadow-lg shadow-primary/10' : ''}>
              {plan.popular && (
                <div className="text-xs font-medium text-primary text-center py-1 bg-primary/10">
                  Most Popular
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  {plan.period && <span className="text-muted-foreground">{plan.period}</span>}
                </div>
                <ul className="space-y-2">
                  {plan.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <svg className="w-4 h-4 text-primary flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.name === 'Free' ? (
                  <Button asChild className="w-full" variant={plan.popular ? 'default' : 'outline'}>
                    <Link href={`/api/onboarding/complete?companyId=${companyId}`}>
                      {plan.cta}
                    </Link>
                  </Button>
                ) : (
                  <Button className="w-full" variant={plan.popular ? 'default' : 'outline'} disabled>
                    {plan.cta} (Coming Soon)
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>

        <div className="text-center pt-4">
          <Button asChild variant="ghost" size="sm">
            <Link href="/onboarding/features">Back to features</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
