import Link from 'next/link';

export default function HomePage() {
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

