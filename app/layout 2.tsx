import type { Metadata } from 'next';
import { DM_Sans } from 'next/font/google';
import { WhopApp, WhopThemeScript } from '@whop/react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Member Churn & Engagement Tracker',
  description: 'Whop app for member health and retention analytics',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <WhopThemeScript />
      </head>
      <body
        className={`${dmSans.variable} font-sans antialiased min-h-screen`}
      >
        <WhopApp>
          {children}
          <Toaster />
        </WhopApp>
      </body>
    </html>
  );
}
