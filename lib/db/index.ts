import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

const HARDCODED_DATABASE_URL = 'postgresql://keepr_db_r0qx_user:nxi5Nj2Sb3RoLRL8pXM8tsjWpN796Tq3@dpg-d6t5fk4hg0os73fjfnfg-a.oregon-postgres.render.com/keepr_db_r0qx';

const pool = new Pool({
  connectionString: HARDCODED_DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export const db = drizzle(pool, { schema });
