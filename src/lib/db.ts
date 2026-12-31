import mysql from "mysql2/promise";
import { getDatabaseEnv } from "@/lib/env";

declare global {
  var __mysqlPool: mysql.Pool | undefined;
}

function createPool(): mysql.Pool {
  const env = getDatabaseEnv();
  const tlsOptions = env.enableTls ? { minVersion: "TLSv1.2" as const } : undefined;

  if (env.url) {
    return mysql.createPool({
      uri: env.url,
      ssl: tlsOptions,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });
  }

  return mysql.createPool({
    host: env.host,
    port: env.port,
    user: env.user,
    password: env.password,
    database: env.database,
    ssl: tlsOptions,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

/**
 * Returns a shared MySQL connection pool.
 * Reuses the pool across Next.js hot reloads in development.
 */
export function getDbPool(): mysql.Pool {
  if (!globalThis.__mysqlPool) {
    globalThis.__mysqlPool = createPool();
  }
  return globalThis.__mysqlPool;
}
