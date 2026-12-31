import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword } from "@/lib/password";
import { createSessionToken } from "@/lib/session";

const mockFindUserByUsername = vi.fn();
const mockCookiesGet = vi.fn();

vi.mock("@/repositories/user.repository", () => ({
  findUserByUsername: (...args: unknown[]) => mockFindUserByUsername(...args),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (...args: unknown[]) => mockCookiesGet(...args),
  }),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { middleware } from "@/middleware";

describe("auth API routes and middleware", () => {
  const originalSecret = process.env.AUTH_SECRET;
  const originalCookieName = process.env.SESSION_COOKIE_NAME;

  beforeEach(() => {
    process.env.AUTH_SECRET = "unit-test-auth-secret-value";
    process.env.SESSION_COOKIE_NAME = "sisfor_keluarga_session";
    mockFindUserByUsername.mockReset();
    mockCookiesGet.mockReset();
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalSecret;
    }
    if (originalCookieName === undefined) {
      delete process.env.SESSION_COOKIE_NAME;
    } else {
      process.env.SESSION_COOKIE_NAME = originalCookieName;
    }
  });

  it("POST /api/auth/login rejects invalid JSON and invalid payload", async () => {
    const badJsonReq = new Request("http://localhost/api/auth/login", {
      method: "POST",
      body: "{bad-json",
    });
    const badJsonRes = await loginPost(badJsonReq);
    expect(badJsonRes.status).toBe(400);

    const invalidPayloadReq = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "", password: "" }),
    });
    const invalidPayloadRes = await loginPost(invalidPayloadReq);
    expect(invalidPayloadRes.status).toBe(400);
    const invalidBody = await invalidPayloadRes.json();
    expect(invalidBody.error.code).toBe("VALIDATION_ERROR");
    expect(invalidBody.error.details.username).toBeDefined();
  });

  it("POST /api/auth/login sets session cookie for Divisi Keluarga", async () => {
    const pass = "keluarga-pass-123";
    mockFindUserByUsername.mockResolvedValue({
      id: 1,
      username: "petugas.keluarga",
      passwordHash: hashPassword(pass),
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
      isActive: true,
    });

    const req = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "petugas.keluarga", password: pass }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.user.role).toBe("Divisi Keluarga");

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("sisfor_keluarga_session=");
    expect(setCookie.toLowerCase()).toContain("httponly");
  });

  it("POST /api/auth/login rejects non-Divisi Keluarga role with 403", async () => {
    const pass = "bpjs-pass-123";
    mockFindUserByUsername.mockResolvedValue({
      id: 2,
      username: "petugas.bpjs",
      passwordHash: hashPassword(pass),
      fullName: "Hendra Wijaya",
      role: "Divisi BPJS",
      isActive: true,
    });

    const req = new Request("http://localhost/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "petugas.bpjs", password: pass }),
    });

    const res = await loginPost(req);
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error.code).toBe("FORBIDDEN_ROLE");
  });

  it("POST /api/auth/logout clears session cookie", async () => {
    const res = await logoutPost();
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("sisfor_keluarga_session=");
    expect(setCookie).toContain("Max-Age=0");
  });

  it("GET /api/auth/me enforces authentication and role", async () => {
    mockCookiesGet.mockReturnValue(undefined);
    const unauthRes = await meGet();
    expect(unauthRes.status).toBe(401);

    const forbiddenToken = await createSessionToken({
      id: 5,
      username: "other",
      fullName: "Other Role",
      role: "Divisi Penggajian",
    });
    mockCookiesGet.mockReturnValue({ value: forbiddenToken });
    const forbiddenRes = await meGet();
    expect(forbiddenRes.status).toBe(403);

    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    const okRes = await meGet();
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.data.user.username).toBe("petugas.keluarga");
  });

  it("middleware redirects unauthenticated users and non-Divisi Keluarga users", async () => {
    const unauthReq = new NextRequest("http://localhost/");
    const unauthRes = await middleware(unauthReq);
    expect(unauthRes.status).toBe(307);
    expect(unauthRes.headers.get("location")).toBe("http://localhost/login");

    const unauthApiReq = new NextRequest("http://localhost/api/employees");
    const unauthApiRes = await middleware(unauthApiReq);
    expect(unauthApiRes.status).toBe(401);

    const otherRoleToken = await createSessionToken({
      id: 2,
      username: "personalia",
      fullName: "Staff Personalia",
      role: "Divisi Personalia",
    });
    const wrongRoleReq = new NextRequest("http://localhost/", {
      headers: {
        cookie: `sisfor_keluarga_session=${otherRoleToken}`,
      },
    });
    const wrongRoleRes = await middleware(wrongRoleReq);
    expect(wrongRoleRes.status).toBe(307);
    expect(wrongRoleRes.headers.get("location")).toBe(
      "http://localhost/unauthorized"
    );

    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    const validReq = new NextRequest("http://localhost/", {
      headers: {
        cookie: `sisfor_keluarga_session=${validToken}`,
      },
    });
    const validRes = await middleware(validReq);
    expect(validRes.headers.get("x-middleware-next")).toBe("1");

    const loginWhileAuthedReq = new NextRequest("http://localhost/login", {
      headers: {
        cookie: `sisfor_keluarga_session=${validToken}`,
      },
    });
    const loginWhileAuthedRes = await middleware(loginWhileAuthedReq);
    expect(loginWhileAuthedRes.status).toBe(307);
    expect(loginWhileAuthedRes.headers.get("location")).toBe(
      "http://localhost/"
    );

    const healthReq = new NextRequest("http://localhost/api/health");
    const healthRes = await middleware(healthReq);
    expect(healthRes.headers.get("x-middleware-next")).toBe("1");
  });
});
