import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSessionToken, verifySessionToken } from "@/lib/session";
import { loginSchema } from "@/validators/auth.validator";

describe("password helpers", () => {
  it("hashes and verifies matching passwords", () => {
    const sampleInput = "keluarga-secret-pass";
    const stored = hashPassword(sampleInput);

    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword(sampleInput, stored)).toBe(true);
    expect(verifyPassword("wrong-password", stored)).toBe(false);
  });

  it("rejects malformed stored hashes safely", () => {
    expect(verifyPassword("anything", "invalid-format")).toBe(false);
    expect(verifyPassword("anything", "bcrypt$salt$hash")).toBe(false);
    expect(verifyPassword("anything", "scrypt$salt$nothex")).toBe(false);
  });
});

describe("session token helpers", () => {
  const originalSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    process.env.AUTH_SECRET = "unit-test-auth-secret-value";
  });

  afterEach(() => {
    if (originalSecret === undefined) {
      delete process.env.AUTH_SECRET;
    } else {
      process.env.AUTH_SECRET = originalSecret;
    }
  });

  it("creates and verifies a valid session token", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken(
      {
        id: 1,
        username: "petugas.keluarga",
        fullName: "Siti Aminah",
        role: "Divisi Keluarga",
      },
      now
    );

    const payload = await verifySessionToken(token, now + 60_000);
    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe(1);
    expect(payload?.username).toBe("petugas.keluarga");
    expect(payload?.fullName).toBe("Siti Aminah");
    expect(payload?.role).toBe("Divisi Keluarga");
  });

  it("rejects tampered tokens", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken(
      {
        id: 2,
        username: "petugas",
        fullName: "Budi",
        role: "Divisi Keluarga",
      },
      now
    );

    const [payloadPart, sigPart] = token.split(".");
    const tamperedSig = `${sigPart.slice(0, -1)}${sigPart.endsWith("a") ? "b" : "a"}`;
    const tamperedToken = `${payloadPart}.${tamperedSig}`;

    expect(await verifySessionToken(tamperedToken, now)).toBeNull();
  });

  it("rejects expired tokens", async () => {
    const now = 1_700_000_000_000;
    const token = await createSessionToken(
      {
        id: 3,
        username: "petugas",
        fullName: "Rina",
        role: "Divisi Keluarga",
      },
      now
    );

    // 9 hours later (> 8 hours TTL)
    const expiredNow = now + 9 * 60 * 60 * 1000;
    expect(await verifySessionToken(token, expiredNow)).toBeNull();
  });

  it("throws when signing without AUTH_SECRET and returns null when verifying", async () => {
    delete process.env.AUTH_SECRET;

    await expect(
      createSessionToken({
        id: 1,
        username: "petugas",
        fullName: "Test",
        role: "Divisi Keluarga",
      })
    ).rejects.toThrow("AUTH_SECRET");

    expect(await verifySessionToken("abc.def")).toBeNull();
  });
});

describe("loginSchema", () => {
  it("validates and trims username", () => {
    const result = loginSchema.safeParse({
      username: "  petugas01  ",
      password: "valid-password",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.username).toBe("petugas01");
    }
  });

  it("rejects empty username or password", () => {
    const result = loginSchema.safeParse({
      username: "   ",
      password: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.flatten().fieldErrors;
      expect(fields.username?.length).toBeGreaterThan(0);
      expect(fields.password?.length).toBeGreaterThan(0);
    }
  });
});
