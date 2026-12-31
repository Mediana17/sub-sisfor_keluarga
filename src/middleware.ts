import { NextResponse, type NextRequest } from "next/server";
import { errorResponse } from "@/lib/api-response";
import { getSessionCookieName } from "@/lib/env";
import { isAllowedOfficerRole, verifySessionToken } from "@/lib/session";

const PUBLIC_API_ROUTES = new Set([
  "/api/health",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/auth/me",
]);

function isSafeInternalPath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//");
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (PUBLIC_API_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  const cookieName = getSessionCookieName();
  const token = request.cookies.get(cookieName)?.value ?? "";
  const session = token ? await verifySessionToken(token) : null;

  if (pathname.startsWith("/api/")) {
    if (!session) {
      return NextResponse.json(
        errorResponse("UNAUTHORIZED", "Autentikasi diperlukan."),
        { status: 401 }
      );
    }

    if (!isAllowedOfficerRole(session.role)) {
      return NextResponse.json(
        errorResponse(
          "FORBIDDEN_ROLE",
          "Akses ditolak. Hanya akun Divisi Keluarga yang diizinkan."
        ),
        { status: 403 }
      );
    }

    return NextResponse.next();
  }

  if (pathname === "/unauthorized") {
    return NextResponse.next();
  }

  if (pathname === "/login") {
    if (session) {
      const targetPath = isAllowedOfficerRole(session.role)
        ? "/"
        : "/unauthorized";
      return NextResponse.redirect(new URL(targetPath, request.url));
    }
    return NextResponse.next();
  }

  if (!session) {
    const loginUrl = new URL("/login", request.url);
    const fullTarget = `${pathname}${search}`;
    if (pathname !== "/" && isSafeInternalPath(fullTarget)) {
      loginUrl.searchParams.set("next", fullTarget);
    }
    return NextResponse.redirect(loginUrl);
  }

  if (!isAllowedOfficerRole(session.role)) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
