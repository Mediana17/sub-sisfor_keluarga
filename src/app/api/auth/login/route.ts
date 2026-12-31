import { NextResponse } from "next/server";
import {
  errorResponse,
  formatZodFieldErrors,
  successResponse,
} from "@/lib/api-response";
import { getAuthEnv, getSessionCookieName } from "@/lib/env";
import { createSessionToken } from "@/lib/session";
import { authenticateOfficer } from "@/services/auth.service";
import { loginSchema } from "@/validators/auth.validator";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch (error) {
    const errorCode =
      error &&
      typeof error === "object" &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : undefined;

    console.error("[api/auth/login] Internal authentication error", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Non-Error thrown",
      ...(errorCode ? { code: errorCode } : {}),
    });

    return NextResponse.json(
      errorResponse("INVALID_JSON", "Format request JSON tidak valid."),
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      errorResponse(
        "VALIDATION_ERROR",
        "Data login tidak valid.",
        formatZodFieldErrors(parsed.error)
      ),
      { status: 400 }
    );
  }

  try {
    const result = await authenticateOfficer(
      parsed.data.username,
      parsed.data.password
    );

    if (!result.ok) {
      const errorRes = NextResponse.json(
        errorResponse(result.code, result.message),
        { status: result.status }
      );
      if (result.status === 403) {
        errorRes.cookies.delete(getSessionCookieName());
      }
      return errorRes;
    }

    const token = await createSessionToken(result.user);
    const { sessionCookieName, sessionMaxAgeSeconds } = getAuthEnv();

    const response = NextResponse.json(
      successResponse({ user: result.user }),
      { status: 200 }
    );

    response.cookies.set(sessionCookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: sessionMaxAgeSeconds,
    });

    return response;
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat memproses autentikasi."
      ),
      { status: 500 }
    );
  }
}
