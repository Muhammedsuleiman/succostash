# keepr — Member Churn & Engagement Tracker

keepr is a Whop App Store application that gives creators a real-time health dashboard for every member — engagement scores, at-risk members, and automations to keep people from churning.

## Tech stack

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS + shadcn-style components
- Whop SDKs: `@whop/api`, `@whop/react`
- PostgreSQL (Railway) + Drizzle ORM
- Vercel Cron for nightly score recalculation

## Getting started

1. Install dependencies:

```bash
npm install
```

2. Create `.env.local` based on `.env.example` and set:

- `NEXT_PUBLIC_WHOP_APP_ID`
- `WHOP_API_KEY`
- `WHOP_WEBHOOK_SECRET`
- `DATABASE_URL` (your Railway Postgres URL)
- `CRON_SECRET` (any random string, used to protect the cron endpoint)

3. Run the dev server:

```bash
npm run dev
```

4. In Whop Developer Dashboard, point:

- App path → `/experiences/[experienceId]`
- Dashboard path → `/dashboard/[companyId]`
- Webhook URL → `/api/webhooks/whop` with membership + payment events

