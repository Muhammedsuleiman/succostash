import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function WelcomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-b from-background to-background/80">
      <div className="max-w-lg w-full text-center space-y-8">
        <div className="space-y-4">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-10 h-10 text-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Welcome to Keepr</h1>
          <p className="text-lg text-muted-foreground">
            The member health & retention tracker for Whop businesses
          </p>
        </div>

        <div className="space-y-4 pt-4">
          <Button asChild size="lg" className="w-full text-lg h-14">
            <Link href="/onboarding/features">Get Started</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            It only takes 2 minutes to set up
          </p>
        </div>
      </div>
    </main>
  );
}
