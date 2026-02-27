import { defineConfig } from 'drizzle-kit';

const HARDCODED_DATABASE_URL = 'postgresql://postgres:SBcJySrlZsczUMvjpkiJlGjrQVVSVFwv@shuttle.proxy.rlwy.net:47451/railway';

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: HARDCODED_DATABASE_URL,
  },
});
