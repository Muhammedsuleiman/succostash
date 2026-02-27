'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const features = [
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
    title: 'Health Scores',
    description: 'Every member gets a score (0-100) based on engagement, payments, and tenure.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    ),
    title: 'At-Risk Alerts',
    description: 'Get notified when members show signs of churning — failed payments, cancellations, low activity.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
      </svg>
    ),
    title: 'Automations',
    description: 'Set up automatic actions when members hit risk thresholds.',
  },
  {
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    title: 'Reduce Churn',
    description: 'Spot problems early and protect your recurring revenue.',
  },
];

export default function FeaturesPage() {
  const [mounted, setMounted] = useState(false);
  const [visibleFeatures, setVisibleFeatures] = useState<number[]>([]);

  useEffect(() => {
    setMounted(true);
    
    const timers = features.map((_, index) => 
      setTimeout(() => {
        setVisibleFeatures(prev => [...prev, index]);
      }, 150 * (index + 1))
    );

    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-8">
      <div className="max-w-2xl w-full space-y-10">
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-black dark:text-white">
            What you get
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400 max-w-sm mx-auto">
            Everything you need to keep members healthy
          </p>
        </div>

        <div className="space-y-4">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`
                p-5 sm:p-6 rounded-2xl 
                border border-neutral-200 dark:border-neutral-800
                bg-white dark:bg-neutral-900
                transition-all duration-500
                ${mounted && visibleFeatures.includes(index) 
                  ? 'opacity-100 translate-y-0' 
                  : 'opacity-0 translate-y-4'
                }
                hover:border-neutral-300 dark:hover:border-neutral-700
              `}
            >
              <div className="flex items-start gap-4">
                <div 
                  className="
                    w-12 h-12 rounded-xl 
                    bg-black dark:bg-white 
                    flex items-center justify-center 
                    flex-shrink-0 text-white dark:text-black
                    transition-transform duration-300 hover:scale-110
                  "
                >
                  {feature.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg text-black dark:text-white">
                    {feature.title}
                  </h3>
                  <p className="text-neutral-600 dark:text-neutral-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-4">
          <Link href="/onboarding/welcome" className="flex-1">
            <button 
              className="
                w-full px-6 py-3.5 
                border border-neutral-300 dark:border-neutral-700
                text-neutral-700 dark:text-neutral-300 
                font-medium rounded-full
                transition-all duration-300
                hover:bg-neutral-100 dark:hover:bg-neutral-800
              "
            >
              Back
            </button>
          </Link>
          <Link href="/onboarding/upgrade" className="flex-1">
            <button 
              className="
                w-full px-6 py-3.5 
                bg-black dark:bg-white 
                text-white dark:text-black 
                font-medium rounded-full
                transition-all duration-300
                hover:scale-[1.02] hover:shadow-lg
                active:scale-[0.98]
              "
            >
              Continue
            </button>
          </Link>
        </div>

        <div className="flex justify-center gap-2 pt-2">
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="w-2 h-2 rounded-full bg-black dark:bg-white" />
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>
      </div>
    </main>
  );
}
