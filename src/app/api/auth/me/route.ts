import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";

export async function GET() {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { session } = auth;
    return NextResponse.json(
      successResponse({
        user: {
          id: session.sub,
          username: session.username,
          fullName: session.fullName,
          role: session.role,
        },
      }),
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      errorResponse("INTERNAL_ERROR", "Gagal memeriksa sesi pengguna."),
      { status: 500 }
    );
  }
}
