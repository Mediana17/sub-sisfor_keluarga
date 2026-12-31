import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { formatSqlDate, formatSqlTimestamp } from "@/lib/date-format";
import { getDbPool } from "@/lib/db";
import type {
  FamilyChangeLog,
  FamilyEventType,
  FamilyMember,
  FamilyMemberStatus,
  FamilyRelationType,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface FamilyMemberRow extends RowDataPacket {
  id: number;
  employee_id: number;
  family_code: string | null;
  nik: string | null;
  relation_type: FamilyRelationType;
  relation_label: string;
  name: string;
  gender: Gender;
  birth_place: string;
  birth_date: Date | string;
  marital_status: MaritalStatus;
  kk_number: string | null;
  marriage_cert_number: string | null;
  status: FamilyMemberStatus;
  event_date: Date | string;
  created_at: Date | string;
}

interface FamilyChangeLogRow extends RowDataPacket {
  id: number;
  employee_id: number;
  family_member_id: number | null;
  event_type: FamilyEventType;
  event_date: Date | string;
  summary: string;
  recorded_by: string;
  created_at: Date | string;
}

const MEMBER_SELECT_COLUMNS = `id, employee_id, family_code, nik, relation_type, relation_label, name, gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date, created_at`;

function mapFamilyMemberRow(row: FamilyMemberRow): FamilyMember {
  return {
    id: row.id,
    employeeId: row.employee_id,
    familyCode: row.family_code ?? null,
    nik: row.nik ?? null,
    relationType: row.relation_type,
    relationLabel: row.relation_label,
    name: row.name,
    gender: row.gender,
    birthPlace: row.birth_place,
    birthDate: formatSqlDate(row.birth_date),
    maritalStatus: row.marital_status,
    kkNumber: row.kk_number ?? null,
    marriageCertNumber: row.marriage_cert_number ?? null,
    status: row.status,
    eventDate: formatSqlDate(row.event_date),
    createdAt: formatSqlTimestamp(row.created_at),
  };
}

function mapFamilyChangeLogRow(row: FamilyChangeLogRow): FamilyChangeLog {
  return {
    id: row.id,
    employeeId: row.employee_id,
    familyMemberId: row.family_member_id,
    eventType: row.event_type,
    eventDate: formatSqlDate(row.event_date),
    summary: row.summary,
    recordedBy: row.recorded_by,
    createdAt: formatSqlTimestamp(row.created_at),
  };
}

export async function findFamilyMembersByEmployeeId(
  employeeId: number
): Promise<FamilyMember[]> {
  const pool = getDbPool();
  const [rows] = await pool.execute<FamilyMemberRow[]>(
    `SELECT ${MEMBER_SELECT_COLUMNS}
     FROM family_members
     WHERE employee_id = ?
     ORDER BY status ASC, FIELD(relation_type, 'Spouse', 'Child'), event_date DESC, id DESC`,
    [employeeId]
  );

  return rows.map(mapFamilyMemberRow);
}

export async function findFamilyMemberById(
  memberId: number
): Promise<FamilyMember | null> {
  const pool = getDbPool();
  const [rows] = await pool.execute<FamilyMemberRow[]>(
    `SELECT ${MEMBER_SELECT_COLUMNS}
     FROM family_members
     WHERE id = ?
     LIMIT 1`,
    [memberId]
  );

  return rows[0] ? mapFamilyMemberRow(rows[0]) : null;
}

export async function findFamilyChangeLogsByEmployeeId(
  employeeId: number
): Promise<FamilyChangeLog[]> {
  const pool = getDbPool();
  const [rows] = await pool.execute<FamilyChangeLogRow[]>(
    `SELECT id, employee_id, family_member_id, event_type, event_date, summary, recorded_by, created_at
     FROM family_change_logs
     WHERE employee_id = ?
     ORDER BY created_at DESC, id DESC`,
    [employeeId]
  );

  return rows.map(mapFamilyChangeLogRow);
}

export interface CreateFamilyMemberInput {
  employeeId: number;
  familyCode: string | null;
  nik: string | null;
  relationType: FamilyRelationType;
  relationLabel: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  kkNumber: string | null;
  marriageCertNumber: string | null;
  eventDate: string;
  eventType: FamilyEventType;
  summary: string;
  recordedBy: string;
}

export async function createFamilyMemberWithLog(
  input: CreateFamilyMemberInput
): Promise<{ member: FamilyMember; log: FamilyChangeLog }> {
  const pool = getDbPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [memberResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO family_members (
         employee_id, family_code, nik, relation_type, relation_label, name,
         gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)`,
      [
        input.employeeId,
        input.familyCode,
        input.nik,
        input.relationType,
        input.relationLabel,
        input.name,
        input.gender,
        input.birthPlace,
        input.birthDate,
        input.maritalStatus,
        input.kkNumber,
        input.marriageCertNumber,
        input.eventDate,
      ]
    );
    const memberId = memberResult.insertId;

    const [logResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO family_change_logs (employee_id, family_member_id, event_type, event_date, summary, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.employeeId,
        memberId,
        input.eventType,
        input.eventDate,
        input.summary,
        input.recordedBy,
      ]
    );
    const logId = logResult.insertId;

    const [memberRows] = await connection.execute<FamilyMemberRow[]>(
      `SELECT ${MEMBER_SELECT_COLUMNS} FROM family_members WHERE id = ? LIMIT 1`,
      [memberId]
    );
    const [logRows] = await connection.execute<FamilyChangeLogRow[]>(
      `SELECT id, employee_id, family_member_id, event_type, event_date, summary, recorded_by, created_at
       FROM family_change_logs WHERE id = ? LIMIT 1`,
      [logId]
    );

    await connection.commit();

    return {
      member: mapFamilyMemberRow(memberRows[0]),
      log: mapFamilyChangeLogRow(logRows[0]),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export interface BatchMemberItemRecord {
  familyCode: string | null;
  nik: string | null;
  relationType: FamilyRelationType;
  relationLabel: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  kkNumber: string | null;
  marriageCertNumber: string | null;
  eventDate: string;
  eventType: FamilyEventType;
  summary: string;
}

export async function createFamilyMembersBatchWithLog(
  employeeId: number,
  items: BatchMemberItemRecord[],
  recordedBy: string
): Promise<{ members: FamilyMember[]; logs: FamilyChangeLog[] }> {
  const pool = getDbPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const createdMembers: FamilyMember[] = [];
    const createdLogs: FamilyChangeLog[] = [];

    for (const item of items) {
      const [memberResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO family_members (
           employee_id, family_code, nik, relation_type, relation_label, name,
           gender, birth_place, birth_date, marital_status, kk_number, marriage_cert_number, status, event_date
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', ?)`,
        [
          employeeId,
          item.familyCode,
          item.nik,
          item.relationType,
          item.relationLabel,
          item.name,
          item.gender,
          item.birthPlace,
          item.birthDate,
          item.maritalStatus,
          item.kkNumber,
          item.marriageCertNumber,
          item.eventDate,
        ]
      );
      const memberId = memberResult.insertId;

      const [logResult] = await connection.execute<ResultSetHeader>(
        `INSERT INTO family_change_logs (employee_id, family_member_id, event_type, event_date, summary, recorded_by)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          employeeId,
          memberId,
          item.eventType,
          item.eventDate,
          item.summary,
          recordedBy,
        ]
      );
      const logId = logResult.insertId;

      const [memberRows] = await connection.execute<FamilyMemberRow[]>(
        `SELECT ${MEMBER_SELECT_COLUMNS} FROM family_members WHERE id = ? LIMIT 1`,
        [memberId]
      );
      const [logRows] = await connection.execute<FamilyChangeLogRow[]>(
        `SELECT id, employee_id, family_member_id, event_type, event_date, summary, recorded_by, created_at
         FROM family_change_logs WHERE id = ? LIMIT 1`,
        [logId]
      );

      createdMembers.push(mapFamilyMemberRow(memberRows[0]));
      createdLogs.push(mapFamilyChangeLogRow(logRows[0]));
    }

    await connection.commit();
    return { members: createdMembers, logs: createdLogs };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export interface DeactivateFamilyMemberInput {
  employeeId: number;
  familyMemberId: number;
  eventDate: string;
  eventType: FamilyEventType;
  summary: string;
  recordedBy: string;
}

export interface UpdateFamilyMemberInput {
  employeeId: number;
  familyMemberId: number;
  familyCode: string | null;
  nik: string;
  relationType: FamilyRelationType;
  relationLabel: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  kkNumber: string | null;
  marriageCertNumber: string | null;
  eventDate: string;
  correctionDate: string;
  summary: string;
  recordedBy: string;
}

export async function updateFamilyMemberWithLog(
  input: UpdateFamilyMemberInput
): Promise<{ member: FamilyMember; log: FamilyChangeLog }> {
  const pool = getDbPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [updateResult] = await connection.execute<ResultSetHeader>(
      `UPDATE family_members
       SET family_code = ?, nik = ?, relation_type = ?, relation_label = ?,
           name = ?, gender = ?, birth_place = ?, birth_date = ?,
           marital_status = ?, kk_number = ?, marriage_cert_number = ?, event_date = ?
       WHERE id = ? AND employee_id = ?`,
      [
        input.familyCode,
        input.nik,
        input.relationType,
        input.relationLabel,
        input.name,
        input.gender,
        input.birthPlace,
        input.birthDate,
        input.maritalStatus,
        input.kkNumber,
        input.marriageCertNumber,
        input.eventDate,
        input.familyMemberId,
        input.employeeId,
      ]
    );

    if (updateResult.affectedRows === 0) {
      throw new Error("FAMILY_MEMBER_UPDATE_NOT_APPLIED");
    }

    const [logResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO family_change_logs (
         employee_id, family_member_id, event_type, event_date, summary, recorded_by
       )
       VALUES (?, ?, 'MemberUpdated', ?, ?, ?)`,
      [
        input.employeeId,
        input.familyMemberId,
        input.correctionDate,
        input.summary,
        input.recordedBy,
      ]
    );
    const logId = logResult.insertId;

    const [memberRows] = await connection.execute<FamilyMemberRow[]>(
      `SELECT ${MEMBER_SELECT_COLUMNS}
       FROM family_members
       WHERE id = ? AND employee_id = ?
       LIMIT 1`,
      [input.familyMemberId, input.employeeId]
    );
    const [logRows] = await connection.execute<FamilyChangeLogRow[]>(
      `SELECT id, employee_id, family_member_id, event_type, event_date, summary, recorded_by, created_at
       FROM family_change_logs
       WHERE id = ?
       LIMIT 1`,
      [logId]
    );

    await connection.commit();

    return {
      member: mapFamilyMemberRow(memberRows[0]),
      log: mapFamilyChangeLogRow(logRows[0]),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function deactivateFamilyMemberWithLog(
  input: DeactivateFamilyMemberInput
): Promise<{ member: FamilyMember; log: FamilyChangeLog }> {
  const pool = getDbPool();
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [updateResult] = await connection.execute<ResultSetHeader>(
      `UPDATE family_members
       SET status = 'Inactive', event_date = ?
       WHERE id = ? AND employee_id = ? AND status = 'Active'`,
      [input.eventDate, input.familyMemberId, input.employeeId]
    );

    if (updateResult.affectedRows === 0) {
      throw new Error("TARGET_MEMBER_NOT_ACTIVE");
    }

    const [logResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO family_change_logs (employee_id, family_member_id, event_type, event_date, summary, recorded_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.employeeId,
        input.familyMemberId,
        input.eventType,
        input.eventDate,
        input.summary,
        input.recordedBy,
      ]
    );
    const logId = logResult.insertId;

    const [memberRows] = await connection.execute<FamilyMemberRow[]>(
      `SELECT ${MEMBER_SELECT_COLUMNS} FROM family_members WHERE id = ? LIMIT 1`,
      [input.familyMemberId]
    );
    const [logRows] = await connection.execute<FamilyChangeLogRow[]>(
      `SELECT id, employee_id, family_member_id, event_type, event_date, summary, recorded_by, created_at
       FROM family_change_logs WHERE id = ? LIMIT 1`,
      [logId]
    );

    await connection.commit();

    return {
      member: mapFamilyMemberRow(memberRows[0]),
      log: mapFamilyChangeLogRow(logRows[0]),
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
