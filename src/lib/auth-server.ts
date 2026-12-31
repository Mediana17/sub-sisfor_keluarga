import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api-response";
import { getSessionCookieName } from "@/lib/env";
import { isAllowedOfficerRole, verifySessionToken } from "@/lib/session";
import type { SessionPayload } from "@/types/domain";

/**
 * Reads and verifies the current session cookie from Next.js server context
 * (Server Components and Route Handlers).
 */
export async function getServerSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const cookieName = getSessionCookieName();
  const token = cookieStore.get(cookieName)?.value;

  if (!token) {
    return null;
  }

  return verifySessionToken(token);
}

export type OfficerSessionCheck =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Enforces an authenticated Divisi Keluarga officer session for API route handlers.
 */
export async function requireOfficerSession(): Promise<OfficerSessionCheck> {
  const session = await getServerSession();

  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        errorResponse("UNAUTHORIZED", "Sesi tidak ditemukan atau sudah berakhir."),
        { status: 401 }
      ),
    };
  }

  if (!isAllowedOfficerRole(session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        errorResponse(
          "FORBIDDEN_ROLE",
          "Akses ditolak. Hanya akun Divisi Keluarga yang diizinkan."
        ),
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
