import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import {
  listEmployeesForQuickSelect,
  lookupEmployeeByNip,
} from "@/services/employee.service";
import type { Employee } from "@/types/domain";
import { nipSearchSchema } from "@/validators/employee.validator";

const mockFindEmployeeByNip = vi.fn();
const mockFindAllEmployees = vi.fn();
const mockCookiesGet = vi.fn();

vi.mock("@/repositories/employee.repository", () => ({
  findEmployeeByNip: (...args: unknown[]) => mockFindEmployeeByNip(...args),
  findAllEmployees: (...args: unknown[]) => mockFindAllEmployees(...args),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (...args: unknown[]) => mockCookiesGet(...args),
  }),
}));

import { GET as employeeGet } from "@/app/api/employees/route";

const SAMPLE_EMPLOYEE: Employee = {
  id: 1,
  nip: "199001012015011001",
  nik: null,
  name: "Budi Santoso",
  gender: "M",
  birthPlace: "Jakarta",
  birthDate: "1990-01-01",
  currentMaritalStatus: "Married",
};

describe("nipSearchSchema", () => {
  it("accepts valid numeric or alphanumeric-hyphen NIP and trims whitespace", () => {
    const res1 = nipSearchSchema.safeParse({ nip: "  199001012015011001  " });
    expect(res1.success).toBe(true);
    if (res1.success) {
      expect(res1.data.nip).toBe("199001012015011001");
    }

    const res2 = nipSearchSchema.safeParse({ nip: "EMP-2026-01" });
    expect(res2.success).toBe(true);
  });

  it("rejects empty, overly long, or malformed NIP", () => {
    expect(nipSearchSchema.safeParse({ nip: "   " }).success).toBe(false);
    expect(nipSearchSchema.safeParse({ nip: "A".repeat(33) }).success).toBe(
      false
    );
    expect(nipSearchSchema.safeParse({ nip: "NIP@123" }).success).toBe(false);
    expect(nipSearchSchema.safeParse({ nip: "123 456" }).success).toBe(false);
  });

  it("lists quick-select options without exposing full employee records", async () => {
    const options = [
      {
        nip: "P001",
        name: "Udin",
        currentMaritalStatus: "Married" as const,
      },
    ];

    await expect(
      listEmployeesForQuickSelect({
        findAllEmployees: async () => options,
      })
    ).resolves.toEqual(options);
  });
});

describe("employee service", () => {
  it("returns employee data when NIP exists", async () => {
    const result = await lookupEmployeeByNip("199001012015011001", {
      findEmployeeByNip: async () => SAMPLE_EMPLOYEE,
    });

    expect(result).toEqual({
      ok: true,
      employee: SAMPLE_EMPLOYEE,
    });
  });

  it("returns 404 EMPLOYEE_NOT_FOUND when NIP does not exist", async () => {
    const result = await lookupEmployeeByNip("999999999999999999", {
      findEmployeeByNip: async () => null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(404);
      expect(result.code).toBe("EMPLOYEE_NOT_FOUND");
    }
  });
});

describe("GET /api/employees", () => {
  const originalSecret = process.env.AUTH_SECRET;
  const originalCookieName = process.env.SESSION_COOKIE_NAME;

  beforeEach(() => {
    process.env.AUTH_SECRET = "unit-test-auth-secret-value";
    process.env.SESSION_COOKIE_NAME = "sisfor_keluarga_session";
    mockFindEmployeeByNip.mockReset();
    mockFindAllEmployees.mockReset();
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

  it("enforces authentication and Divisi Keluarga role", async () => {
    mockCookiesGet.mockReturnValue(undefined);
    const unauthRes = await employeeGet(new Request("http://localhost/api/employees"));
    expect(unauthRes.status).toBe(401);
    expect(mockFindAllEmployees).not.toHaveBeenCalled();

    const otherRoleToken = await createSessionToken({
      id: 2,
      username: "bpjs",
      fullName: "Staff BPJS",
      role: "Divisi BPJS",
    });
    mockCookiesGet.mockReturnValue({ value: otherRoleToken });
    const forbiddenRes = await employeeGet(new Request("http://localhost/api/employees"));
    expect(forbiddenRes.status).toBe(403);
    expect(mockFindAllEmployees).not.toHaveBeenCalled();
  });

  it("returns 400 with specific validation message without querying DB on invalid NIP", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });

    const emptyRes = await employeeGet(
      new Request("http://localhost/api/employees?nip=")
    );
    expect(emptyRes.status).toBe(400);
    const emptyBody = await emptyRes.json();
    expect(emptyBody.error.code).toBe("VALIDATION_ERROR");
    expect(mockFindEmployeeByNip).not.toHaveBeenCalled();

    const badCharRes = await employeeGet(
      new Request("http://localhost/api/employees?nip=123@abc")
    );
    expect(badCharRes.status).toBe(400);
    const badCharBody = await badCharRes.json();
    expect(badCharBody.error.code).toBe("VALIDATION_ERROR");
    expect(mockFindEmployeeByNip).not.toHaveBeenCalled();
  });

  it("returns 404 when NIP is not found", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindEmployeeByNip.mockResolvedValue(null);

    const res = await employeeGet(
      new Request("http://localhost/api/employees?nip=0000000000")
    );
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error.code).toBe("EMPLOYEE_NOT_FOUND");
  });

  it("returns 200 with employee data when NIP is found", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindEmployeeByNip.mockResolvedValue(SAMPLE_EMPLOYEE);

    const res = await employeeGet(
      new Request("http://localhost/api/employees?nip=199001012015011001")
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({
      success: true,
      data: {
        employee: SAMPLE_EMPLOYEE,
      },
    });
  });

  it("returns the authenticated quick-select employee list when NIP is omitted", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindAllEmployees.mockResolvedValue([
      {
        nip: "P001",
        name: "Udin",
        currentMaritalStatus: "Married",
      },
    ]);

    const res = await employeeGet(
      new Request("http://localhost/api/employees")
    );

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      success: true,
      data: {
        employees: [
          {
            nip: "P001",
            name: "Udin",
            currentMaritalStatus: "Married",
          },
        ],
      },
    });
  });
});
