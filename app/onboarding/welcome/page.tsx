'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function WelcomePage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 sm:p-8">
      <div 
        className={`
          max-w-lg w-full text-center space-y-8
          transition-all duration-700 ease-out
          ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
        `}
      >
        <div className="space-y-6">
          <div 
            className="
              w-24 h-24 sm:w-28 sm:h-28 rounded-2xl 
              bg-black dark:bg-white 
              flex items-center justify-center mx-auto
              transition-transform duration-500 hover:scale-105
            "
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-12 h-12 sm:w-14 sm:h-14 text-white dark:text-black"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
              />
            </svg>
          </div>
          
          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-black dark:text-white">
              Keepr
            </h1>
            <p className="text-lg sm:text-xl text-neutral-600 dark:text-neutral-400 max-w-sm mx-auto">
              Track member health. Reduce churn. Grow your business.
            </p>
          </div>
        </div>

        <div className="space-y-4 pt-8">
          <Link href="/onboarding/features">
            <button 
              className="
                w-full max-w-sm mx-auto block
                px-8 py-4 
                bg-black dark:bg-white 
                text-white dark:text-black 
                font-medium text-lg rounded-full
                transition-all duration-300
                hover:scale-[1.02] hover:shadow-xl
                active:scale-[0.98]
              "
            >
              Get Started
            </button>
          </Link>
          
          <p className="text-sm text-neutral-500 dark:text-neutral-500">
            2 minutes to set up • No credit card required
          </p>
        </div>

        <div className="pt-8 flex justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-black dark:bg-white" />
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
          <div className="w-2 h-2 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>
      </div>
    </main>
  );
}
