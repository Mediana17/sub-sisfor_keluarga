import type { RowDataPacket } from "mysql2/promise";
import { getDbPool } from "@/lib/db";
import type { InternalUser } from "@/types/domain";

interface InternalUserRow extends RowDataPacket {
  id: number;
  username: string;
  password_hash: string;
  full_name: string;
  role: string;
  is_active: number | boolean;
}

/**
 * Fetches an internal user account by username from MySQL.
 * Pure data-access layer without HTTP or business logic.
 */
export async function findUserByUsername(
  username: string
): Promise<InternalUser | null> {
  const pool = getDbPool();
  const [rows] = await pool.execute<InternalUserRow[]>(
    `SELECT id, username, password_hash, full_name, role, is_active
     FROM internal_users
     WHERE username = ?
     LIMIT 1`,
    [username]
  );

  const row = rows[0];
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    fullName: row.full_name,
    role: row.role,
    isActive: Boolean(row.is_active),
  };
}
