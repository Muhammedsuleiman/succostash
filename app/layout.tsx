import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import { WhopThemeScript } from '@whop/react';
import { WhopApp } from '@whop/react/components';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'keepr — Member Churn & Engagement Tracker',
  description: 'Whop app for member health and retention analytics',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const hasWhop =
    typeof process.env.NEXT_PUBLIC_WHOP_APP_ID === 'string' &&
    process.env.NEXT_PUBLIC_WHOP_APP_ID.length > 0;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>{hasWhop && <WhopThemeScript />}</head>
      <body className={`${dmSans.variable} font-sans antialiased min-h-screen`}>
        {hasWhop ? (
          <WhopApp>
            {children}
            <Toaster />
          </WhopApp>
        ) : (
          <>
            {children}
            <Toaster />
          </>
        )}
      </body>
    </html>
  );
}

