import type { Metadata, Viewport } from 'next';
import { DM_Sans } from 'next/font/google';
import { WhopThemeScript } from '@whop/react';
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

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={dmSans.variable}>
      <head>
        <WhopThemeScript />
      </head>
      <body className="min-h-screen">
        <Toaster />
        {children}
      </body>
    </html>
  );
}
