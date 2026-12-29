import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import * as schema from './schema/index.js';

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseConnection {
  pool: Pool;
  db: Database;
}

function buildPoolConfig(connectionString: string): PoolConfig {
  const hasExplicitSslMode = /[?&]sslmode=/i.test(connectionString);
  const isNeonHost = connectionString.includes('neon.tech');

  return {
    connectionString,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Neon uses publicly trusted TLS certificates; verify by default when sslmode is not explicitly set.
    ...(isNeonHost && !hasExplicitSslMode ? { ssl: { rejectUnauthorized: true } } : {}),
  };
}

export function createDb(connectionString = process.env.DATABASE_URL): DatabaseConnection {
  if (!connectionString || connectionString.trim().length === 0) {
    throw new Error('DATABASE_URL environment variable is required to connect to PostgreSQL.');
  }

  const pool = new Pool(buildPoolConfig(connectionString));
  const db = drizzle(pool, { schema });
  return { pool, db };
}

const globalForDb = globalThis as unknown as {
  __danangDbConnection?: DatabaseConnection;
};

export function getDb(): Database {
  if (!globalForDb.__danangDbConnection) {
    globalForDb.__danangDbConnection = createDb();
  }
  return globalForDb.__danangDbConnection.db;
}

export async function closeDb(): Promise<void> {
  if (globalForDb.__danangDbConnection) {
    await globalForDb.__danangDbConnection.pool.end();
    globalForDb.__danangDbConnection = undefined;
  }
}
