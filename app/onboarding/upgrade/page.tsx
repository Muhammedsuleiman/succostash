'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const plans = [
  {
    name: 'Free',
    key: 'free',
    price: '$0',
    description: 'For testing and small communities',
    features: ['Up to 30 members', 'Basic health scores', 'Email support'],
    cta: 'Current Plan',
    popular: false,
  },
  {
    name: 'Growth',
    key: 'growth',
    price: '$19',
    period: '/month',
    description: 'For growing businesses',
    features: ['Up to 200 members', 'Advanced analytics', 'At-risk alerts', 'Priority support'],
    cta: 'Upgrade',
    popular: true,
  },
];

export default function UpgradePage() {
  const [mounted, setMounted] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams(window.location.search);
    setCompanyId(params.get('companyId'));
  }, []);

  const handleUpgrade = async (planKey: string) => {
    if (!companyId) return;
    
    setLoading(planKey);
    
    try {
      const response = await fetch('/api/checkout/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planKey, companyId }),
      });

      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else if (data.error) {
        alert(data.error);
      }
    } catch (error) {
      console.error('Upgrade error:', error);
      alert('Failed to create checkout session');
    } finally {
      setLoading(null);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-8">
      <div 
        className={`
          max-w-3xl w-full space-y-10
          transition-all duration-700 ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black dark:text-white">
            Choose your plan
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            Start free, upgrade when you&apos;re ready
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4 sm:gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`
                relative p-6 sm:p-8 rounded-2xl 
                border transition-all duration-300
                ${plan.popular 
                  ? 'border-black dark:border-white bg-black dark:bg-white' 
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900'
                }
                hover:scale-[1.02]
              `}
            >
              {plan.popular && (
                <div 
                  className="
                    absolute -top-3 left-1/2 -translate-x-1/2
                    px-3 py-1 text-xs font-medium
                    bg-white dark:bg-black text-black dark:text-white
                    rounded-full border border-neutral-200 dark:border-neutral-800
                  "
                >
                  Recommended
                </div>
              )}
              
              <div className="space-y-4">
                <div>
                  <h3 className={`
                    text-lg font-semibold
                    ${plan.popular ? 'text-white dark:text-black' : 'text-black dark:text-white'}
                  `}>
                    {plan.name}
                  </h3>
                  <p className={`
                    text-sm
                    ${plan.popular ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-500'}
                  `}>
                    {plan.description}
                  </p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className={`
                    text-4xl font-bold
                    ${plan.popular ? 'text-white dark:text-black' : 'text-black dark:text-white'}
                  `}>
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className={`
                      text-sm
                      ${plan.popular ? 'text-neutral-300 dark:text-neutral-600' : 'text-neutral-500'}
                    `}>
                      {plan.period}
                    </span>
                  )}
                </div>

                <ul className="space-y-2">
                  {plan.features.map((feature, i) => (
                    <li 
                      key={i} 
                      className="flex items-center gap-2 text-sm"
                    >
                      <svg 
                        className={`
                          w-4 h-4 flex-shrink-0
                          ${plan.popular ? 'text-white dark:text-black' : 'text-black dark:text-white'}
                        `} 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      <span className={plan.popular ? 'text-neutral-300' : 'text-neutral-600 dark:text-neutral-400'}>
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                {plan.key === 'free' ? (
                  <button 
                    disabled
                    className={`
                      w-full py-3.5 mt-2
                      font-medium rounded-full
                      cursor-not-allowed opacity-50
                      bg-neutral-200 dark:bg-neutral-800 text-neutral-500
                    `}
                  >
                    {plan.cta}
                  </button>
                ) : (
                  <button 
                    onClick={() => handleUpgrade(plan.key)}
                    disabled={loading === plan.key}
                    className={`
                      w-full py-3.5 mt-2
                      font-medium rounded-full
                      transition-all duration-300
                      ${plan.popular 
                        ? 'bg-white dark:bg-black text-black dark:text-white hover:scale-[1.02]' 
                        : 'bg-black dark:bg-white text-white dark:text-black hover:scale-[1.02]'
                      }
                      disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                  >
                    {loading === plan.key ? 'Loading...' : plan.cta}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <Link 
            href="/onboarding/features" 
            className="text-sm text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 transition-colors"
          >
            ← Back to features
          </Link>
        </div>

        <div className="flex justify-center gap-2 pt-2">
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="w-2 h-2 rounded-full bg-black dark:bg-white" />
        </div>
      </div>
    </main>
  );
}
