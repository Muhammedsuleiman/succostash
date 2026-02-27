import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const HARDCODED_DATABASE_URL = 'postgresql://postgres:SBcJySrlZsczUMvjpkiJlGjrQVVSVFwv@shuttle.proxy.rlwy.net:47451/railway';

const pool = new Pool({
  connectionString: HARDCODED_DATABASE_URL,
});

export const db = drizzle(pool, { schema });
