import { verifyPassword } from "@/lib/password";
import { isAllowedOfficerRole } from "@/lib/session";
import { findUserByUsername } from "@/repositories/user.repository";
import type { AuthenticatedUser, InternalUser } from "@/types/domain";

export { isAllowedOfficerRole };

export type AuthFailureCode =
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_INACTIVE"
  | "FORBIDDEN_ROLE";

export type AuthResult =
  | { ok: true; user: AuthenticatedUser }
  | {
      ok: false;
      code: AuthFailureCode;
      status: 401 | 403;
      message: string;
    };

export interface AuthServiceDeps {
  findUserByUsername?: (username: string) => Promise<InternalUser | null>;
}

/**
 * Authenticates an internal officer and enforces the "Divisi Keluarga" role rule.
 */
export async function authenticateOfficer(
  username: string,
  password: string,
  deps: AuthServiceDeps = {}
): Promise<AuthResult> {
  const lookupUser = deps.findUserByUsername ?? findUserByUsername;
  const user = await lookupUser(username);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return {
      ok: false,
      code: "INVALID_CREDENTIALS",
      status: 401,
      message: "Username atau kata sandi tidak valid.",
    };
  }

  if (!user.isActive) {
    return {
      ok: false,
      code: "ACCOUNT_INACTIVE",
      status: 403,
      message: "Akun Anda sedang nonaktif. Hubungi administrator sistem.",
    };
  }

  if (!isAllowedOfficerRole(user.role)) {
    return {
      ok: false,
      code: "FORBIDDEN_ROLE",
      status: 403,
      message:
        "Akses ditolak. Hanya akun dengan role Divisi Keluarga yang diizinkan mengakses sistem ini.",
    };
  }

  return {
    ok: true,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    },
  };
}
