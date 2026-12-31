import type { RowDataPacket } from "mysql2/promise";
import { formatSqlDate, formatSqlTimestamp } from "@/lib/date-format";
import { getDbPool } from "@/lib/db";
import type {
  BpjsFamilyReportRecord,
  FamilyMemberStatus,
  Gender,
  MaritalStatus,
  MonthlyExportSummaryRecord,
} from "@/types/domain";

interface MonthlyExportRowPacket extends RowDataPacket {
  nip: string;
  name: string;
  current_marital_status: MaritalStatus;
  active_spouse_count: number | string;
  active_child_count: number | string;
  active_dependents_count: number | string;
  last_updated_at: Date | string;
}

interface BpjsFamilyReportRowPacket extends RowDataPacket {
  family_code: string | null;
  nip: string;
  nik: string | null;
  name: string;
  gender: Gender;
  birth_place: string;
  birth_date: Date | string;
  marital_status: MaritalStatus;
  relation_label: string;
  kk_number: string | null;
  marriage_cert_number: string | null;
  status: FamilyMemberStatus;
  updated_at: Date | string;
}

/**
 * Queries monthly family recapitulation per employee for Payroll,
 * counting ONLY Active Spouse and Child dependents.
 */
export async function findMonthlyFamilyExportRecords(): Promise<
  MonthlyExportSummaryRecord[]
> {
  const pool = getDbPool();
  const [rows] = await pool.execute<MonthlyExportRowPacket[]>(
    `SELECT
       e.nip,
       e.name,
       e.current_marital_status,
       SUM(CASE WHEN fm.id IS NOT NULL AND fm.relation_type = 'Spouse' THEN 1 ELSE 0 END) AS active_spouse_count,
       SUM(CASE WHEN fm.id IS NOT NULL AND fm.relation_type = 'Child' THEN 1 ELSE 0 END) AS active_child_count,
       SUM(CASE WHEN fm.id IS NOT NULL AND fm.relation_type IN ('Spouse', 'Child') THEN 1 ELSE 0 END) AS active_dependents_count,
       GREATEST(
         e.updated_at,
         COALESCE(MAX(fm.updated_at), e.updated_at),
         COALESCE(
           (SELECT MAX(fcl.created_at) FROM family_change_logs fcl WHERE fcl.employee_id = e.id),
           e.updated_at
         )
       ) AS last_updated_at
     FROM employees e
     LEFT JOIN family_members fm
       ON fm.employee_id = e.id
       AND fm.status = 'Active'
     GROUP BY e.id, e.nip, e.name, e.current_marital_status, e.updated_at
     ORDER BY e.nip ASC`
  );

  return rows.map((row) => ({
    nip: row.nip,
    name: row.name,
    currentMaritalStatus: row.current_marital_status,
    activeSpouseCount: Number(row.active_spouse_count) || 0,
    activeChildCount: Number(row.active_child_count) || 0,
    activeDependentsCount: Number(row.active_dependents_count) || 0,
    lastUpdatedAt: formatSqlTimestamp(row.last_updated_at),
  }));
}

/**
 * Combines the read-only employee profile with active spouse and child rows.
 */
export async function findActiveBpjsFamilyDetails(): Promise<
  BpjsFamilyReportRecord[]
> {
  const pool = getDbPool();
  const [rows] = await pool.execute<BpjsFamilyReportRowPacket[]>(
    `SELECT
       family_code,
       nip,
       nik,
       name,
       gender,
       birth_place,
       birth_date,
       marital_status,
       relation_label,
       kk_number,
       marriage_cert_number,
       status,
       updated_at
     FROM (
       SELECT
         NULL AS family_code,
         e.nip,
         e.nik,
         e.name,
         e.gender,
         e.birth_place,
         e.birth_date,
         e.current_marital_status AS marital_status,
         'Pegawai' AS relation_label,
         NULL AS kk_number,
         NULL AS marriage_cert_number,
         'Active' AS status,
         e.updated_at,
         0 AS relation_order
       FROM employees e

       UNION ALL

       SELECT
         fm.family_code,
         e.nip,
         COALESCE(NULLIF(fm.nik, ''), e.nik) AS nik,
         fm.name,
         fm.gender,
         fm.birth_place,
         fm.birth_date,
         fm.marital_status,
         fm.relation_label,
         fm.kk_number,
         fm.marriage_cert_number,
         fm.status,
         fm.updated_at,
         1 AS relation_order
       FROM family_members fm
       INNER JOIN employees e ON e.id = fm.employee_id
       WHERE fm.status = 'Active'
         AND fm.relation_type IN ('Spouse', 'Child')
     ) active_family
     ORDER BY nip ASC, relation_order ASC, relation_label ASC, name ASC`
  );

  return rows.map((row) => ({
    familyCode: row.family_code ?? null,
    nip: row.nip,
    nik: row.nik ?? null,
    name: row.name,
    gender: row.gender,
    birthPlace: row.birth_place,
    birthDate: formatSqlDate(row.birth_date),
    maritalStatus: row.marital_status,
    relationLabel: row.relation_label,
    kkNumber: row.kk_number ?? null,
    marriageCertNumber: row.marriage_cert_number ?? null,
    status: row.status,
    updatedAt: formatSqlTimestamp(row.updated_at),
  }));
}
