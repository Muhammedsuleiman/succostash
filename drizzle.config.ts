import { defineConfig } from 'drizzle-kit';

const HARDCODED_DATABASE_URL = 'postgresql://keepr_db_r0qx_user:nxi5Nj2Sb3RoLRL8pXM8tsjWpN796Tq3@dpg-d6t5fk4hg0os73fjfnfg-a.oregon-postgres.render.com/keepr_db_r0qx?sslmode=require';

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: HARDCODED_DATABASE_URL,
  },
});
