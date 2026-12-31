import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/password";
import {
  authenticateOfficer,
  isAllowedOfficerRole,
} from "@/services/auth.service";
import type { InternalUser } from "@/types/domain";

describe("auth service", () => {
  const samplePassword = "my-internal-password";
  const passwordHash = hashPassword(samplePassword);

  const validOfficer: InternalUser = {
    id: 10,
    username: "andi.keluarga",
    passwordHash,
    fullName: "Andi Pratama",
    role: "Divisi Keluarga",
    isActive: true,
  };

  it("allows only Divisi Keluarga role", () => {
    expect(isAllowedOfficerRole("Divisi Keluarga")).toBe(true);
    expect(isAllowedOfficerRole("Divisi Personalia")).toBe(false);
    expect(isAllowedOfficerRole("Divisi BPJS")).toBe(false);
    expect(isAllowedOfficerRole("")).toBe(false);
  });

  it("authenticates valid Divisi Keluarga officer", async () => {
    const result = await authenticateOfficer("andi.keluarga", samplePassword, {
      findUserByUsername: async () => validOfficer,
    });

    expect(result).toEqual({
      ok: true,
      user: {
        id: 10,
        username: "andi.keluarga",
        fullName: "Andi Pratama",
        role: "Divisi Keluarga",
      },
    });
  });

  it("returns 401 when user is not found", async () => {
    const result = await authenticateOfficer("unknown", samplePassword, {
      findUserByUsername: async () => null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
      expect(result.code).toBe("INVALID_CREDENTIALS");
    }
  });

  it("returns 401 when password is incorrect", async () => {
    const result = await authenticateOfficer("andi.keluarga", "wrong-pass", {
      findUserByUsername: async () => validOfficer,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(401);
      expect(result.code).toBe("INVALID_CREDENTIALS");
    }
  });

  it("returns 403 when account is inactive", async () => {
    const result = await authenticateOfficer("andi.keluarga", samplePassword, {
      findUserByUsername: async () => ({
        ...validOfficer,
        isActive: false,
      }),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
      expect(result.code).toBe("ACCOUNT_INACTIVE");
    }
  });

  it("returns 403 when user has a non-Divisi Keluarga role", async () => {
    const result = await authenticateOfficer("budi.personalia", samplePassword, {
      findUserByUsername: async () => ({
        ...validOfficer,
        username: "budi.personalia",
        role: "Divisi Personalia",
      }),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
      expect(result.code).toBe("FORBIDDEN_ROLE");
    }
  });
});
