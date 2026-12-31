import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { getSessionCookieName } from "@/lib/env";

export async function POST() {
  try {
    const cookieName = getSessionCookieName();
    const response = NextResponse.json(
      successResponse({ loggedOut: true }),
      { status: 200 }
    );

    response.cookies.set(cookieName, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch {
    return NextResponse.json(
      errorResponse("INTERNAL_ERROR", "Gagal memproses logout."),
      { status: 500 }
    );
  }
}
