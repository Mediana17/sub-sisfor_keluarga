import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSessionToken } from "@/lib/session";
import {
  buildBpjsExportCsv,
  buildFamilyStatusLabel,
  buildMonthlyExportCsv,
  createBpjsFamilyExport,
  createMonthlyFamilyExport,
  escapeCsvCell,
  getBpjsExportFilename,
  getMonthlyExportFilename,
} from "@/services/export.service";
import type {
  BpjsFamilyReportRecord,
  MonthlyExportSummaryRecord,
} from "@/types/domain";

const mockFindMonthlyFamilyExportRecords = vi.fn();
const mockFindActiveBpjsFamilyDetails = vi.fn();
const mockCookiesGet = vi.fn();

vi.mock("@/repositories/export.repository", () => ({
  findActiveBpjsFamilyDetails: (...args: unknown[]) =>
    mockFindActiveBpjsFamilyDetails(...args),
  findMonthlyFamilyExportRecords: (...args: unknown[]) =>
    mockFindMonthlyFamilyExportRecords(...args),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (...args: unknown[]) => mockCookiesGet(...args),
  }),
}));

import { GET as monthlyExportGet } from "@/app/api/exports/monthly/route";

describe("monthly export helpers & service", () => {
  it("formats active-only family status labels accurately", () => {
    expect(
      buildFamilyStatusLabel({
        activeSpouseCount: 1,
        activeChildCount: 2,
        currentMaritalStatus: "Married",
      })
    ).toBe("1 Pasangan, 2 Anak Aktif");

    expect(
      buildFamilyStatusLabel({
        activeSpouseCount: 1,
        activeChildCount: 0,
        currentMaritalStatus: "Married",
      })
    ).toBe("1 Pasangan Aktif");

    expect(
      buildFamilyStatusLabel({
        activeSpouseCount: 0,
        activeChildCount: 1,
        currentMaritalStatus: "Divorced",
      })
    ).toBe("1 Anak Aktif");

    expect(
      buildFamilyStatusLabel({
        activeSpouseCount: 0,
        activeChildCount: 0,
        currentMaritalStatus: "Divorced",
      })
    ).toBe("Tidak Ada Tanggungan Aktif (Cerai Hidup)");
  });

  it("escapes CSV cells and prevents formula injection", () => {
    expect(escapeCsvCell("Budi, S.Kom")).toBe('"Budi, S.Kom"');
    expect(escapeCsvCell('Nama "Petugas"')).toBe('"Nama ""Petugas"""');
    expect(escapeCsvCell("=CMD()")).toBe("'=CMD()");
    expect(escapeCsvCell(3)).toBe("3");
  });

  it("builds UTF-8 BOM CSV with required PRD columns", async () => {
    const sampleRecords: MonthlyExportSummaryRecord[] = [
      {
        nip: "199001012015011001",
        name: "Budi Santoso",
        currentMaritalStatus: "Married",
        activeSpouseCount: 1,
        activeChildCount: 2,
        activeDependentsCount: 3,
        lastUpdatedAt: "2026-12-09T10:15:30.000Z",
      },
      {
        nip: "199205142018032002",
        name: "Sari, Indah",
        currentMaritalStatus: "Single",
        activeSpouseCount: 0,
        activeChildCount: 0,
        activeDependentsCount: 0,
        lastUpdatedAt: "2026-12-01T08:00:00.000Z",
      },
    ];

    const artifact = await createMonthlyFamilyExport({
      findRecords: async () => sampleRecords,
      now: new Date(Date.UTC(2026, 11, 10)),
    });

    expect(artifact.filename).toBe("rekap-keluarga-pegawai-2026-12.csv");
    expect(artifact.rowCount).toBe(2);
    expect(artifact.csvContent.startsWith("\uFEFF")).toBe(true);

    const lines = artifact.csvContent.slice(1).split("\r\n");
    expect(lines[0]).toBe(
      "NIP,Nama,Status Keluarga,Jumlah Tanggungan Aktif,Tanggal Update Terakhir"
    );
    expect(lines[1]).toBe(
      '199001012015011001,Budi Santoso,"1 Pasangan, 2 Anak Aktif",3,2026-12-09 10:15:30'
    );
    expect(lines[2]).toBe(
      '199205142018032002,"Sari, Indah",Tidak Ada Tanggungan Aktif (Belum Menikah),0,2026-12-01 08:00:00'
    );
  });

  it("generates empty-data CSV with headers only", () => {
    const csv = buildMonthlyExportCsv([]);
    expect(csv).toBe(
      "\uFEFFNIP,Nama,Status Keluarga,Jumlah Tanggungan Aktif,Tanggal Update Terakhir"
    );
    expect(getMonthlyExportFilename(new Date(Date.UTC(2026, 0, 5)))).toBe(
      "rekap-keluarga-pegawai-2026-01.csv"
    );
  });

  it("builds active BPJS detail CSV with employee and family columns", async () => {
    const records: BpjsFamilyReportRecord[] = [
      {
        familyCode: "Kel001",
        nip: "P001",
        nik: "1371010101800001",
        name: "Udin",
        gender: "M",
        birthPlace: "Padang",
        birthDate: "1980-01-01",
        maritalStatus: "Married",
        relationLabel: "Pegawai",
        kkNumber: "1371010101100001",
        marriageCertNumber: null,
        status: "Active",
        updatedAt: "2026-12-10T00:00:00.000Z",
      },
    ];

    const artifact = await createBpjsFamilyExport({
      findBpjsRecords: async () => records,
      now: new Date(Date.UTC(2026, 11, 10)),
    });

    expect(artifact.filename).toBe("detail-bpjs-keluarga-2026-12.csv");
    expect(artifact.rowCount).toBe(1);
    expect(artifact.csvContent.startsWith("\uFEFF")).toBe(true);
    expect(artifact.csvContent).toContain(
      "Kode Keluarga,NIP,NIK,Nama,Jenis Kelamin,Tempat Lahir,Tanggal Lahir,Status Pernikahan,Hubungan dengan Pegawai,No. KK,No. Surat Nikah,Status,Tanggal Update Terakhir"
    );
    expect(artifact.csvContent).toContain(
      "Kel001,P001,1371010101800001,Udin,Laki-laki,Padang,1980-01-01,Menikah,Pegawai,1371010101100001,,Aktif,2026-12-10 00:00:00"
    );
    expect(
      buildBpjsExportCsv([]).startsWith("\uFEFFKode Keluarga,NIP")
    ).toBe(true);
    expect(getBpjsExportFilename(new Date(Date.UTC(2026, 0, 5)))).toBe(
      "detail-bpjs-keluarga-2026-01.csv"
    );
  });
});

describe("GET /api/exports/monthly", () => {
  const originalSecret = process.env.AUTH_SECRET;
  const originalCookieName = process.env.SESSION_COOKIE_NAME;

  beforeEach(() => {
    process.env.AUTH_SECRET = "unit-test-auth-secret-value";
    process.env.SESSION_COOKIE_NAME = "sisfor_keluarga_session";
    mockFindMonthlyFamilyExportRecords.mockReset();
    mockFindActiveBpjsFamilyDetails.mockReset();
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

  it("rejects unauthenticated and non-Divisi Keluarga users", async () => {
    mockCookiesGet.mockReturnValue(undefined);
    const unauthRes = await monthlyExportGet(
      new Request("http://localhost/api/exports/monthly")
    );
    expect(unauthRes.status).toBe(401);

    const otherToken = await createSessionToken({
      id: 3,
      username: "gaji",
      fullName: "Staff Gaji",
      role: "Divisi Penggajian",
    });
    mockCookiesGet.mockReturnValue({ value: otherToken });
    const forbiddenRes = await monthlyExportGet(
      new Request("http://localhost/api/exports/monthly")
    );
    expect(forbiddenRes.status).toBe(403);
  });

  it("returns downloadable CSV with active family data for Divisi Keluarga", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindMonthlyFamilyExportRecords.mockResolvedValue([
      {
        nip: "199001012015011001",
        name: "Budi Santoso",
        currentMaritalStatus: "Married",
        activeSpouseCount: 1,
        activeChildCount: 0,
        activeDependentsCount: 1,
        lastUpdatedAt: "2026-12-10T00:00:00.000Z",
      },
    ]);

    const res = await monthlyExportGet(
      new Request("http://localhost/api/exports/monthly?type=payroll")
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="rekap-keluarga-pegawai-\d{4}-\d{2}\.csv"$/
    );

    const text = await res.text();
    expect(text).toContain(
      "NIP,Nama,Status Keluarga,Jumlah Tanggungan Aktif,Tanggal Update Terakhir"
    );
    expect(text).toContain(
      "199001012015011001,Budi Santoso,1 Pasangan Aktif,1,2026-12-10 00:00:00"
    );
  });

  it("returns BPJS detail CSV when requested", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindActiveBpjsFamilyDetails.mockResolvedValue([
      {
        familyCode: null,
        nip: "P001",
        nik: "1371010101800001",
        name: "Udin",
        gender: "M",
        birthPlace: "Padang",
        birthDate: "1980-01-01",
        maritalStatus: "Single",
        relationLabel: "Pegawai",
        kkNumber: null,
        marriageCertNumber: null,
        status: "Active",
        updatedAt: "2026-12-10T00:00:00.000Z",
      },
    ]);

    const res = await monthlyExportGet(
      new Request("http://localhost/api/exports/monthly?type=bpjs")
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Disposition")).toMatch(
      /^attachment; filename="detail-bpjs-keluarga-\d{4}-\d{2}\.csv"$/
    );
    expect(await res.text()).toContain(
      "P001,1371010101800001,Udin,Laki-laki,Padang"
    );
  });

  it("rejects BPJS CSV when an active participant has no NIK", async () => {
    const validToken = await createSessionToken({
      id: 1,
      username: "petugas.keluarga",
      fullName: "Dewi Lestari",
      role: "Divisi Keluarga",
    });
    mockCookiesGet.mockReturnValue({ value: validToken });
    mockFindActiveBpjsFamilyDetails.mockResolvedValue([
      {
        familyCode: null,
        nip: "P999",
        nik: null,
        name: "Pegawai Tanpa NIK",
        gender: "M",
        birthPlace: "Padang",
        birthDate: "1980-01-01",
        maritalStatus: "Single",
        relationLabel: "Pegawai",
        kkNumber: null,
        marriageCertNumber: null,
        status: "Active",
        updatedAt: "2026-12-10T00:00:00.000Z",
      },
    ]);

    const res = await monthlyExportGet(
      new Request("http://localhost/api/exports/monthly?type=bpjs")
    );

    expect(res.status).toBe(422);
    expect(await res.json()).toMatchObject({
      success: false,
      error: {
        code: "MISSING_NIK",
        message: expect.stringContaining("P999"),
      },
    });
  });
});
