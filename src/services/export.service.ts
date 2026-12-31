import {
  findActiveBpjsFamilyDetails,
  findMonthlyFamilyExportRecords,
} from "@/repositories/export.repository";
import type {
  BpjsFamilyReportRecord,
  FamilyReportOverview,
  Gender,
  MaritalStatus,
  MonthlyExportRow,
  MonthlyExportSummaryRecord,
} from "@/types/domain";

export const MONTHLY_EXPORT_HEADERS = [
  "NIP",
  "Nama",
  "Status Keluarga",
  "Jumlah Tanggungan Aktif",
  "Tanggal Update Terakhir",
] as const;

export const BPJS_EXPORT_HEADERS = [
  "Kode Keluarga",
  "NIP",
  "NIK",
  "Nama",
  "Jenis Kelamin",
  "Tempat Lahir",
  "Tanggal Lahir",
  "Status Pernikahan",
  "Hubungan dengan Pegawai",
  "No. KK",
  "No. Surat Nikah",
  "Status",
  "Tanggal Update Terakhir",
] as const;

const MARITAL_STATUS_LABELS: Record<MaritalStatus, string> = {
  Single: "Belum Menikah",
  Married: "Menikah",
  Divorced: "Cerai Hidup",
  Widowed: "Cerai Mati",
};

const GENDER_LABELS: Record<Gender, string> = {
  M: "Laki-laki",
  F: "Perempuan",
};

export interface ExportServiceDeps {
  findRecords?: () => Promise<MonthlyExportSummaryRecord[]>;
  findBpjsRecords?: () => Promise<BpjsFamilyReportRecord[]>;
  now?: Date;
}

export interface MonthlyExportArtifact {
  filename: string;
  csvContent: string;
  rowCount: number;
  rows: MonthlyExportRow[];
}

export interface BpjsExportArtifact {
  filename: string;
  csvContent: string;
  rowCount: number;
  rows: BpjsFamilyReportRecord[];
}

export class MissingBpjsNikError extends Error {
  constructor(readonly missingNips: string[]) {
    super(
      `Ekspor BPJS ditolak karena NIK belum lengkap untuk NIP: ${missingNips.join(", ")}.`
    );
    this.name = "MissingBpjsNikError";
  }
}

/**
 * Formats an active-only family status summary label for BPJS and Payroll exports.
 */
export function buildFamilyStatusLabel(
  record: Pick<
    MonthlyExportSummaryRecord,
    "activeSpouseCount" | "activeChildCount" | "currentMaritalStatus"
  >
): string {
  const parts: string[] = [];

  if (record.activeSpouseCount > 0) {
    parts.push(`${record.activeSpouseCount} Pasangan`);
  }
  if (record.activeChildCount > 0) {
    parts.push(`${record.activeChildCount} Anak`);
  }

  if (parts.length === 0) {
    const maritalLabel =
      MARITAL_STATUS_LABELS[record.currentMaritalStatus] ??
      record.currentMaritalStatus;
    return `Tidak Ada Tanggungan Aktif (${maritalLabel})`;
  }

  return `${parts.join(", ")} Aktif`;
}

/**
 * Formats an ISO timestamp into a spreadsheet-friendly `YYYY-MM-DD HH:mm:ss` string.
 */
export function formatExportTimestamp(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return isoTimestamp;
  }
  return parsed.toISOString().slice(0, 19).replace("T", " ");
}

/**
 * Escapes a CSV cell per RFC 4180 and prevents spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number): string {
  if (typeof value === "number") {
    return String(value);
  }

  const sanitized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(sanitized)) {
    return `"${sanitized.replace(/"/g, '""')}"`;
  }
  return sanitized;
}

/**
 * Maps active-member database summary records to export rows.
 */
export function mapExportRows(
  records: MonthlyExportSummaryRecord[]
): MonthlyExportRow[] {
  return records.map((record) => ({
    nip: record.nip,
    name: record.name,
    familyStatus: buildFamilyStatusLabel(record),
    activeDependentsCount: record.activeDependentsCount,
    lastUpdatedAt: formatExportTimestamp(record.lastUpdatedAt),
  }));
}

/**
 * Serializes monthly payroll export rows into UTF-8 BOM CSV.
 */
export function buildMonthlyExportCsv(rows: MonthlyExportRow[]): string {
  const headerLine = MONTHLY_EXPORT_HEADERS.map((header) =>
    escapeCsvCell(header)
  ).join(",");

  const dataLines = rows.map((row) =>
    [
      escapeCsvCell(row.nip),
      escapeCsvCell(row.name),
      escapeCsvCell(row.familyStatus),
      escapeCsvCell(row.activeDependentsCount),
      escapeCsvCell(row.lastUpdatedAt),
    ].join(",")
  );

  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}

/**
 * Serializes active BPJS family member rows into UTF-8 BOM CSV.
 */
export function buildBpjsExportCsv(rows: BpjsFamilyReportRecord[]): string {
  const headerLine = BPJS_EXPORT_HEADERS.map((header) =>
    escapeCsvCell(header)
  ).join(",");

  const dataLines = rows.map((row) =>
    [
      escapeCsvCell(row.familyCode ?? "-"),
      escapeCsvCell(row.nip),
      escapeCsvCell(row.nik ?? "-"),
      escapeCsvCell(row.name),
      escapeCsvCell(GENDER_LABELS[row.gender] ?? row.gender),
      escapeCsvCell(row.birthPlace || "-"),
      escapeCsvCell(row.birthDate),
      escapeCsvCell(
        MARITAL_STATUS_LABELS[row.maritalStatus] ?? row.maritalStatus
      ),
      escapeCsvCell(row.relationLabel),
      escapeCsvCell(row.kkNumber ?? "-"),
      escapeCsvCell(row.marriageCertNumber ?? ""),
      escapeCsvCell(row.status === "Active" ? "Aktif" : "Tidak Aktif"),
      escapeCsvCell(formatExportTimestamp(row.updatedAt)),
    ].join(",")
  );

  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}

/**
 * Builds the static export filename scoped to the current YYYY-MM period.
 */
export function getMonthlyExportFilename(
  now: Date = new Date(),
  prefix = "rekap-keluarga-pegawai"
): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${prefix}-${year}-${month}.csv`;
}

export function getBpjsExportFilename(now: Date = new Date()): string {
  return getMonthlyExportFilename(now, "detail-bpjs-keluarga");
}

/**
 * Generates the monthly family export CSV artifact for Payroll consumption.
 */
export async function createMonthlyFamilyExport(
  deps: ExportServiceDeps = {}
): Promise<MonthlyExportArtifact> {
  const fetchRecords = deps.findRecords ?? findMonthlyFamilyExportRecords;
  const records = await fetchRecords();
  const rows = mapExportRows(records);
  const csvContent = buildMonthlyExportCsv(rows);
  const filename = getMonthlyExportFilename(deps.now);

  return {
    filename,
    csvContent,
    rowCount: rows.length,
    rows,
  };
}

/**
 * Generates the active BPJS family details CSV artifact.
 */
export async function createBpjsFamilyExport(
  deps: ExportServiceDeps = {}
): Promise<BpjsExportArtifact> {
  const fetchBpjs = deps.findBpjsRecords ?? findActiveBpjsFamilyDetails;
  const rows = await fetchBpjs();
  const missingNips = [
    ...new Set(
      rows.filter((row) => !row.nik?.trim()).map((row) => row.nip)
    ),
  ];

  if (missingNips.length > 0) {
    throw new MissingBpjsNikError(missingNips);
  }

  const csvContent = buildBpjsExportCsv(rows);
  const filename = getBpjsExportFilename(deps.now);

  return {
    filename,
    csvContent,
    rowCount: rows.length,
    rows,
  };
}

/**
 * Returns both Payroll summary and BPJS active-member details for the dashboard report.
 */
export async function getFamilyReportOverview(
  deps: ExportServiceDeps = {}
): Promise<FamilyReportOverview> {
  const fetchRecords = deps.findRecords ?? findMonthlyFamilyExportRecords;
  const fetchBpjs = deps.findBpjsRecords ?? findActiveBpjsFamilyDetails;

  const [records, bpjsDetails] = await Promise.all([
    fetchRecords(),
    fetchBpjs(),
  ]);

  return {
    payrollSummary: mapExportRows(records),
    bpjsDetails,
  };
}
