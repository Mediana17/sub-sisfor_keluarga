export interface DatabaseEnvConfig {
  url?: string;
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  enableTls: boolean;
}

/**
 * Reads MySQL configuration strictly from environment variables.
 * Never hardcode credentials in source code.
 */
export function getDatabaseEnv(): DatabaseEnvConfig {
  const portRaw = process.env.MYSQL_PORT ?? "3306";
  const parsedPort = Number.parseInt(portRaw, 10);

  return {
    url: process.env.DATABASE_URL,
    host: process.env.MYSQL_HOST ?? "localhost",
    port: Number.isNaN(parsedPort) ? 3306 : parsedPort,
    user: process.env.MYSQL_USER ?? "",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE ?? "sisfor_keluarga",
    enableTls: process.env.TIDB_ENABLE_SSL?.toLowerCase() === "true",
  };
}

export interface AuthEnvConfig {
  secret: string;
  sessionCookieName: string;
  sessionMaxAgeSeconds: number;
}

const DEFAULT_SESSION_COOKIE_NAME = "sisfor_keluarga_session";
const DEFAULT_SESSION_MAX_AGE_SECONDS = 60 * 60 * 8; // 8 hours

/**
 * Reads authentication configuration strictly from environment variables.
 * Throws if AUTH_SECRET is missing when session operations require signing/verifying.
 */
export function getAuthEnv(): AuthEnvConfig {
  const secret = process.env.AUTH_SECRET?.trim() ?? "";
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is not configured.");
  }

  const cookieName =
    process.env.SESSION_COOKIE_NAME?.trim() || DEFAULT_SESSION_COOKIE_NAME;

  return {
    secret,
    sessionCookieName: cookieName,
    sessionMaxAgeSeconds: DEFAULT_SESSION_MAX_AGE_SECONDS,
  };
}

export function getSessionCookieName(): string {
  return process.env.SESSION_COOKIE_NAME?.trim() || DEFAULT_SESSION_COOKIE_NAME;
}
