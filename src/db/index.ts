import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: 10,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 20000,
      allowExitOnIdle: true,
      keepAlive: true,
    });

    global._postgresPool.on('error', (err: Error & { code?: string }) => {
      const code = err?.code ?? '';
      const msg = err?.message ?? '';
      // Cloud SQL Developer Edition scales to zero and closes idle connections with 57P01.
      // pg.Pool automatically evicts the closed client and opens a fresh one on the next query.
      const isExpectedIdleRecycle =
        code === '57P01' ||
        code === '57P02' ||
        code === '57P03' ||
        code === 'ECONNRESET' ||
        code === 'ETIMEDOUT' ||
        msg.includes('terminating connection due to administrator command') ||
        msg.includes('Connection terminated unexpectedly');

      if (!isExpectedIdleRecycle) {
        console.warn(`PostgreSQL pool client warning (${code || 'unknown'}): ${msg}`);
      }
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
