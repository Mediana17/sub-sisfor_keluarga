import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import {
  countActiveDependents,
  getEmployeeFamilyOverview,
  recordFamilyChange,
  updateFamilyMemberDetails,
} from "@/services/family.service";
import type {
  Employee,
  FamilyChangeLog,
  FamilyMember,
} from "@/types/domain";
import {
  familyChangeSchema,
  familyMemberUpdateSchema,
} from "@/validators/family.validator";
import type { BatchMemberItemRecord } from "@/repositories/family.repository";

const mockFindEmployeeById = vi.fn();
const mockFindFamilyMembersByEmployeeId = vi.fn();
const mockFindFamilyMemberById = vi.fn();
const mockFindFamilyChangeLogsByEmployeeId = vi.fn();
const mockCreateFamilyMembersBatchWithLog = vi.fn();
const mockCreateFamilyMemberWithLog = vi.fn();
const mockDeactivateFamilyMemberWithLog = vi.fn();
const mockUpdateFamilyMemberWithLog = vi.fn();
const mockCookiesGet = vi.fn();

vi.mock("@/repositories/employee.repository", () => ({
  findEmployeeById: (...args: unknown[]) => mockFindEmployeeById(...args),
}));

vi.mock("@/repositories/family.repository", () => ({
  findFamilyMembersByEmployeeId: (...args: unknown[]) =>
    mockFindFamilyMembersByEmployeeId(...args),
  findFamilyMemberById: (...args: unknown[]) =>
    mockFindFamilyMemberById(...args),
  findFamilyChangeLogsByEmployeeId: (...args: unknown[]) =>
    mockFindFamilyChangeLogsByEmployeeId(...args),
  createFamilyMembersBatchWithLog: (...args: unknown[]) =>
    mockCreateFamilyMembersBatchWithLog(...args),
  createFamilyMemberWithLog: (...args: unknown[]) =>
    mockCreateFamilyMemberWithLog(...args),
  deactivateFamilyMemberWithLog: (...args: unknown[]) =>
    mockDeactivateFamilyMemberWithLog(...args),
  updateFamilyMemberWithLog: (...args: unknown[]) =>
    mockUpdateFamilyMemberWithLog(...args),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (...args: unknown[]) => mockCookiesGet(...args),
  }),
}));

import {
  GET as familyGet,
  POST as familyPost,
} from "@/app/api/employees/[employeeId]/family/route";
import { PATCH as familyMemberPatch } from "@/app/api/employees/[employeeId]/family/[familyMemberId]/route";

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

const ACTIVE_SPOUSE: FamilyMember = {
  id: 10,
  employeeId: 1,
  familyCode: "Kel001",
  nik: null,
  relationType: "Spouse",
  relationLabel: "Istri",
  name: "Sari Indah",
  gender: "F",
  birthPlace: "Jakarta",
  birthDate: "1992-05-14",
  maritalStatus: "Married",
  kkNumber: null,
  marriageCertNumber: null,
  status: "Active",
  eventDate: "2018-08-17",
  createdAt: "2026-01-01T00:00:00.000Z",
};

const ACTIVE_CHILD: FamilyMember = {
  id: 11,
  employeeId: 1,
  familyCode: "Kel002",
  nik: null,
  relationType: "Child",
  relationLabel: "Anak ke 1",
  name: "Andi Pratama",
  gender: "M",
  birthPlace: "Jakarta",
  birthDate: "2020-03-10",
  maritalStatus: "Single",
  kkNumber: null,
  marriageCertNumber: null,
  status: "Active",
  eventDate: "2020-03-10",
  createdAt: "2026-01-01T00:00:00.000Z",
};

describe("familyChangeSchema", () => {
  it("validates dynamic fields per eventType", () => {
    expect(
      familyChangeSchema.safeParse({
        eventType: "Marriage",
        spouseName: "Sari Indah",
        spouseNik: "1234567890123456",
        spouseBirthDate: "1992-05-14",
        eventDate: "2024-06-01",
      }).success
    ).toBe(true);

    expect(
      familyChangeSchema.safeParse({
        eventType: "ChildBirth",
        childName: "Andi Pratama",
        childNik: "1234567890123457",
        childGender: "M",
        childBirthDate: "2024-02-29",
      }).success
    ).toBe(true);

    expect(
      familyChangeSchema.safeParse({
        eventType: "Divorce",
        familyMemberId: 10,
        eventDate: "2025-01-15",
      }).success
    ).toBe(true);

    expect(
      familyChangeSchema.safeParse({
        eventType: "MemberDeceased",
        familyMemberId: 11,
        eventDate: "2025-03-20",
      }).success
    ).toBe(true);
  });

  it("saves family rows together with audit logs", async () => {
    let familyMembers: FamilyMember[] = [];
    let changeLogs: FamilyChangeLog[] = [];
    let batchItems: BatchMemberItemRecord[] = [];

    const result = await recordFamilyChange(
      1,
      {
        eventType: "BatchAdd",
        familyCode: null,
        kkNumber: null,
        marriageCertNumber: null,
        members: [
          {
            familyCode: "Kel001",
            nik: "1234567890123456",
            relationType: "Child",
            relationLabel: "Anak ke 1",
            name: "Nadia",
            gender: "F",
            birthPlace: "Padang",
            birthDate: "2020-03-10",
            maritalStatus: "Single",
            kkNumber: "KK001",
            marriageCertNumber: null,
            eventDate: "2026-01-01",
          },
        ],
      },
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMembersByEmployeeId: async () => familyMembers,
        findFamilyChangeLogsByEmployeeId: async () => changeLogs,
        createFamilyMembersBatchWithLog: async (
          employeeId,
          items,
          recordedBy
        ) => {
          batchItems = items;
          familyMembers = items.map((item, index) => ({
            ...item,
            id: index + 1,
            employeeId,
            status: "Active",
            createdAt: "2026-01-01T00:00:00.000Z",
          }));
          changeLogs = items.map((item, index) => ({
            id: index + 1,
            employeeId,
            familyMemberId: index + 1,
            eventType: item.eventType,
            eventDate: item.eventDate,
            summary: item.summary,
            recordedBy,
            createdAt: "2026-01-01T00:00:00.000Z",
          }));
          return { members: familyMembers, logs: changeLogs };
        },
      }
    );

    expect(result.ok).toBe(true);
    expect(batchItems.map((item) => item.relationType)).toEqual(["Child"]);
    expect(batchItems.map((item) => item.eventType)).toEqual(["ChildBirth"]);
    if (result.ok) {
      expect(result.overview.familyMembers).toHaveLength(1);
      expect(result.overview.activeDependentsCount).toBe(1);
    }
  });

  it("rejects invalid calendar dates and missing required fields", () => {
    expect(
      familyChangeSchema.safeParse({
        eventType: "Marriage",
        spouseName: "Sari",
        spouseNik: "1234567890123456",
        spouseBirthDate: "2025-02-30",
        eventDate: "2025-06-01",
      }).success
    ).toBe(false);

    expect(
      familyChangeSchema.safeParse({
        eventType: "ChildBirth",
        childName: "",
        childBirthDate: "2025-01-01",
      }).success
    ).toBe(false);

    expect(
      familyChangeSchema.safeParse({
        eventType: "UnknownEvent",
      }).success
    ).toBe(false);
  });

  it("requires at least one family member in BatchAdd", () => {
    expect(
      familyChangeSchema.safeParse({
        eventType: "BatchAdd",
        members: [],
      }).success
    ).toBe(false);

    expect(
      familyChangeSchema.safeParse({
        eventType: "Marriage",
        spouseName: "Sari",
        spouseBirthDate: "2025-02-01",
        eventDate: "2025-06-01",
      }).success
    ).toBe(false);
  });

  it("validates corrected family member details", () => {
    const validUpdate = {
      familyCode: "Kel002",
      nik: "1234567890123457",
      relationType: "Child",
      relationLabel: "Anak ke 1",
      name: "Andi Pratama",
      gender: "M",
      birthPlace: "Jakarta",
      birthDate: "2020-03-10",
      maritalStatus: "Single",
      kkNumber: "KK001",
      marriageCertNumber: "",
      eventDate: "2020-03-10",
    };

    expect(familyMemberUpdateSchema.safeParse(validUpdate).success).toBe(true);
    expect(
      familyMemberUpdateSchema.safeParse({
        ...validUpdate,
        nik: "12345",
      }).success
    ).toBe(false);
    expect(
      familyMemberUpdateSchema.safeParse({
        ...validUpdate,
        birthDate: "2025-02-30",
      }).success
    ).toBe(false);
  });
});

describe("family service", () => {
  it("counts active dependents accurately", () => {
    const count = countActiveDependents([
      ACTIVE_SPOUSE,
      ACTIVE_CHILD,
      { ...ACTIVE_CHILD, id: 12, status: "Inactive" },
    ]);
    expect(count).toBe(2);
  });

  it("rejects Marriage when an active spouse already exists", async () => {
    const res = await recordFamilyChange(
      1,
      {
        eventType: "Marriage",
        familyCode: null,
        spouseName: "Nama Baru",
        spouseNik: "1234567890123456",
        spouseGender: "F",
        spouseBirthPlace: null,
        spouseBirthDate: "1994-01-01",
        kkNumber: null,
        marriageCertNumber: null,
        eventDate: "2026-01-01",
      },
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMembersByEmployeeId: async () => [ACTIVE_SPOUSE],
      }
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(409);
      expect(res.code).toBe("ACTIVE_SPOUSE_EXISTS");
    }
  });

  it("rejects Divorce when target member is a Child", async () => {
    const res = await recordFamilyChange(
      1,
      {
        eventType: "Divorce",
        familyMemberId: 11,
        eventDate: "2026-02-01",
      },
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMemberById: async () => ACTIVE_CHILD,
      }
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(400);
      expect(res.code).toBe("INVALID_DIVORCE_TARGET");
    }
  });

  it("records ChildBirth and returns updated overview with audit log", async () => {
    const createdLog: FamilyChangeLog = {
      id: 100,
      employeeId: 1,
      familyMemberId: 11,
      eventType: "ChildBirth",
      eventDate: "2020-03-10",
      summary: "Kelahiran anak: Andi Pratama",
      recordedBy: "petugas.keluarga",
      createdAt: "2026-12-10T00:00:00.000Z",
    };

    const res = await recordFamilyChange(
      1,
      {
        eventType: "ChildBirth",
        familyCode: null,
        childName: "Andi Pratama",
        childNik: "1234567890123457",
        childGender: "M",
        childBirthPlace: null,
        childBirthDate: "2020-03-10",
        relationLabel: null,
        kkNumber: null,
      },
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        createFamilyMemberWithLog: async () => ({
          member: ACTIVE_CHILD,
          log: createdLog,
        }),
        findFamilyMembersByEmployeeId: async () => [ACTIVE_SPOUSE, ACTIVE_CHILD],
        findFamilyChangeLogsByEmployeeId: async () => [createdLog],
      }
    );

    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.member.relationType).toBe("Child");
      expect(res.log.recordedBy).toBe("petugas.keluarga");
      expect(res.overview.activeDependentsCount).toBe(2);
    }
  });

  it("returns 404 overview if employee does not exist", async () => {
    const res = await getEmployeeFamilyOverview(999, {
      findEmployeeById: async () => null,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(404);
    }
  });

  it("updates member details and records before/after values in the audit log", async () => {
    const input = familyMemberUpdateSchema.parse({
      familyCode: "Kel002",
      nik: "1234567890123457",
      relationType: "Child",
      relationLabel: "Anak ke 1",
      name: "Andi Baru",
      gender: "M",
      birthPlace: "Jakarta",
      birthDate: "2020-03-10",
      maritalStatus: "Single",
      kkNumber: "KK001",
      marriageCertNumber: "",
      eventDate: "2020-03-10",
    });
    const updatedMember = { ...ACTIVE_CHILD, name: "Andi Baru" };
    const auditLog: FamilyChangeLog = {
      id: 101,
      employeeId: 1,
      familyMemberId: ACTIVE_CHILD.id,
      eventType: "MemberUpdated",
      eventDate: "2026-12-10",
      summary: 'Koreksi data Andi Pratama: Nama "Andi Pratama" -> "Andi Baru"',
      recordedBy: "petugas.keluarga",
      createdAt: "2026-12-10T00:00:00.000Z",
    };
    const updateWithLog = vi.fn(async () => ({
      member: updatedMember,
      log: auditLog,
    }));

    const result = await updateFamilyMemberDetails(
      1,
      ACTIVE_CHILD.id,
      input,
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMemberById: async () => ACTIVE_CHILD,
        updateFamilyMemberWithLog: updateWithLog,
        findFamilyMembersByEmployeeId: async () => [
          ACTIVE_SPOUSE,
          updatedMember,
        ],
        findFamilyChangeLogsByEmployeeId: async () => [auditLog],
      }
    );

    expect(updateWithLog).toHaveBeenCalledWith(
      expect.objectContaining({
        familyMemberId: ACTIVE_CHILD.id,
        recordedBy: "petugas.keluarga",
        summary: expect.stringContaining(
          '"Andi Pratama" -> "Andi Baru"'
        ),
      })
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.member.name).toBe("Andi Baru");
      expect(result.log.eventType).toBe("MemberUpdated");
      expect(result.overview.activeDependentsCount).toBe(2);
    }
  });

  it("rejects corrections that would create a second active spouse", async () => {
    const input = familyMemberUpdateSchema.parse({
      familyCode: "Kel002",
      nik: "1234567890123457",
      relationType: "Spouse",
      relationLabel: "Istri",
      name: "Andi Pratama",
      gender: "F",
      birthPlace: "Jakarta",
      birthDate: "2020-03-10",
      maritalStatus: "Married",
      kkNumber: "KK001",
      marriageCertNumber: "",
      eventDate: "2020-03-10",
    });
    const updateWithLog = vi.fn();

    const result = await updateFamilyMemberDetails(
      1,
      ACTIVE_CHILD.id,
      input,
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMemberById: async () => ACTIVE_CHILD,
        findFamilyMembersByEmployeeId: async () => [
          ACTIVE_SPOUSE,
          ACTIVE_CHILD,
        ],
        updateFamilyMemberWithLog: updateWithLog,
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("ACTIVE_SPOUSE_EXISTS");
      expect(result.status).toBe(409);
    }
    expect(updateWithLog).not.toHaveBeenCalled();
  });

  it("rejects a correction when no values changed", async () => {
    const memberWithNik = {
      ...ACTIVE_CHILD,
      nik: "1234567890123457",
    };
    const input = familyMemberUpdateSchema.parse({
      familyCode: memberWithNik.familyCode ?? "",
      nik: memberWithNik.nik,
      relationType: memberWithNik.relationType,
      relationLabel: memberWithNik.relationLabel,
      name: memberWithNik.name,
      gender: memberWithNik.gender,
      birthPlace: memberWithNik.birthPlace,
      birthDate: memberWithNik.birthDate,
      maritalStatus: memberWithNik.maritalStatus,
      kkNumber: memberWithNik.kkNumber ?? "",
      marriageCertNumber: memberWithNik.marriageCertNumber ?? "",
      eventDate: memberWithNik.eventDate,
    });
    const updateWithLog = vi.fn();
    const result = await updateFamilyMemberDetails(
      1,
      memberWithNik.id,
      input,
      "petugas.keluarga",
      {
        findEmployeeById: async () => SAMPLE_EMPLOYEE,
        findFamilyMemberById: async () => memberWithNik,
        updateFamilyMemberWithLog: updateWithLog,
      }
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe("NO_CHANGES");
    }
    expect(updateWithLog).not.toHaveBeenCalled();
  });
});

describe("/api/employees/[employeeId]/family route", () => {
  const originalSecret = process.env.AUTH_SECRET;
  const originalCookieName = process.env.SESSION_COOKIE_NAME;

  beforeEach(() => {
    process.env.AUTH_SECRET = "unit-test-auth-secret-value";
    process.env.SESSION_COOKIE_NAME = "sisfor_keluarga_session";
    mockFindEmployeeById.mockReset();
    mockFindFamilyMembersByEmployeeId.mockReset();
    mockFindFamilyMemberById.mockReset();
    mockFindFamilyChangeLogsByEmployeeId.mockReset();
    mockCreateFamilyMemberWithLog.mockReset();
    mockDeactivateFamilyMemberWithLog.mockReset();
    mockUpdateFamilyMemberWithLog.mockReset();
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

  it("requires authenticated Divisi Keluarga session", async () => {
    mockCookiesGet.mockReturnValue(undefined);
    const res = await familyGet(
      new Request("http://localhost/api/employees/1/family"),
      { params: Promise.resolve({ employeeId: "1" }) }
    );
    expect(res.status).toBe(401);
  });

  it("validates employeeId param and request body", async () => {
    const token = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: token });

    const badIdRes = await familyGet(
      new Request("http://localhost/api/employees/abc/family"),
      { params: Promise.resolve({ employeeId: "abc" }) }
    );
    expect(badIdRes.status).toBe(400);

    const badBodyRes = await familyPost(
      new Request("http://localhost/api/employees/1/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventType: "Marriage", spouseName: "" }),
      }),
      { params: Promise.resolve({ employeeId: "1" }) }
    );
    expect(badBodyRes.status).toBe(400);
  });

  it("records MemberDeceased via POST and returns 201", async () => {
    const token = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: token });
    mockFindEmployeeById.mockResolvedValue(SAMPLE_EMPLOYEE);
    mockFindFamilyMemberById.mockResolvedValue(ACTIVE_CHILD);

    const inactiveChild: FamilyMember = {
      ...ACTIVE_CHILD,
      status: "Inactive",
      eventDate: "2026-10-05",
    };
    const log: FamilyChangeLog = {
      id: 55,
      employeeId: 1,
      familyMemberId: 11,
      eventType: "MemberDeceased",
      eventDate: "2026-10-05",
      summary: "Kematian anggota keluarga: Andi Pratama",
      recordedBy: "petugas.keluarga",
      createdAt: "2026-12-10T00:30:00.000Z",
    };

    mockDeactivateFamilyMemberWithLog.mockResolvedValue({
      member: inactiveChild,
      log,
    });
    mockFindFamilyMembersByEmployeeId.mockResolvedValue([
      ACTIVE_SPOUSE,
      inactiveChild,
    ]);
    mockFindFamilyChangeLogsByEmployeeId.mockResolvedValue([log]);

    const res = await familyPost(
      new Request("http://localhost/api/employees/1/family", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "MemberDeceased",
          familyMemberId: 11,
          eventDate: "2026-10-05",
        }),
      }),
      { params: Promise.resolve({ employeeId: "1" }) }
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.member.status).toBe("Inactive");
    expect(body.data.overview.activeDependentsCount).toBe(1);
    expect(body.data.log.eventType).toBe("MemberDeceased");
  });

  it("PATCH updates family details and returns the correction audit log", async () => {
    const token = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: token });
    mockFindEmployeeById.mockResolvedValue(SAMPLE_EMPLOYEE);
    mockFindFamilyMemberById.mockResolvedValue(ACTIVE_CHILD);

    const updatedMember = { ...ACTIVE_CHILD, name: "Andi Baru" };
    const auditLog: FamilyChangeLog = {
      id: 101,
      employeeId: 1,
      familyMemberId: ACTIVE_CHILD.id,
      eventType: "MemberUpdated",
      eventDate: "2026-12-10",
      summary: 'Koreksi data Andi Pratama: Nama "Andi Pratama" -> "Andi Baru"',
      recordedBy: "petugas.keluarga",
      createdAt: "2026-12-10T00:00:00.000Z",
    };
    mockUpdateFamilyMemberWithLog.mockResolvedValue({
      member: updatedMember,
      log: auditLog,
    });
    mockFindFamilyMembersByEmployeeId.mockResolvedValue([
      ACTIVE_SPOUSE,
      updatedMember,
    ]);
    mockFindFamilyChangeLogsByEmployeeId.mockResolvedValue([auditLog]);

    const response = await familyMemberPatch(
      new Request(
        "http://localhost/api/employees/1/family/11",
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            familyCode: "Kel002",
            nik: "1234567890123457",
            relationType: "Child",
            relationLabel: "Anak ke 1",
            name: "Andi Baru",
            gender: "M",
            birthPlace: "Jakarta",
            birthDate: "2020-03-10",
            maritalStatus: "Single",
            kkNumber: "",
            marriageCertNumber: "",
            eventDate: "2020-03-10",
          }),
        }
      ),
      {
        params: Promise.resolve({
          employeeId: "1",
          familyMemberId: "11",
        }),
      }
    );

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data.member.name).toBe("Andi Baru");
    expect(body.data.log.eventType).toBe("MemberUpdated");
    expect(body.data.log.summary).toContain('"Andi Pratama" -> "Andi Baru"');
  });
});
