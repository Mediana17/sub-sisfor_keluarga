import type { RowDataPacket } from "mysql2/promise";
import { formatSqlDate } from "@/lib/date-format";
import { getDbPool } from "@/lib/db";
import type {
  Employee,
  EmployeeQuickSelectOption,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface EmployeeRow extends RowDataPacket {
  id: number;
  nip: string;
  nik: string | null;
  name: string;
  gender: Gender;
  birth_place: string;
  birth_date: Date | string;
  current_marital_status: MaritalStatus;
}

function mapEmployeeRow(row: EmployeeRow): Employee {
  return {
    id: row.id,
    nip: row.nip,
    nik: row.nik ?? null,
    name: row.name,
    gender: row.gender,
    birthPlace: row.birth_place,
    birthDate: formatSqlDate(row.birth_date),
    currentMaritalStatus: row.current_marital_status,
  };
}

/**
 * Read-only lookup of an employee record by NIP from the Personalia/employees table.
 */
export async function findEmployeeByNip(
  nip: string
): Promise<Employee | null> {
  const pool = getDbPool();
  const [rows] = await pool.execute<EmployeeRow[]>(
    `SELECT id, nip, nik, name, gender, birth_place, birth_date, current_marital_status
     FROM employees
     WHERE nip = ?
     LIMIT 1`,
    [nip]
  );

  return rows[0] ? mapEmployeeRow(rows[0]) : null;
}

/**
 * Read-only lookup of an employee record by primary key ID.
 */
export async function findEmployeeById(
  employeeId: number
): Promise<Employee | null> {
  const pool = getDbPool();
  const [rows] = await pool.execute<EmployeeRow[]>(
    `SELECT id, nip, nik, name, gender, birth_place, birth_date, current_marital_status
     FROM employees
     WHERE id = ?
     LIMIT 1`,
    [employeeId]
  );

  return rows[0] ? mapEmployeeRow(rows[0]) : null;
}

/**
 * Lists all available employees from Sub-Sisfor Personalia for quick-select dropdown.
 */
export async function findAllEmployees(): Promise<EmployeeQuickSelectOption[]> {
  const pool = getDbPool();
  const [rows] = await pool.execute<
    (RowDataPacket & EmployeeQuickSelectOption)[]
  >(
    `SELECT nip, name, current_marital_status AS currentMaritalStatus
     FROM employees
     ORDER BY nip ASC`
  );

  return rows.map((row) => ({
    nip: row.nip,
    name: row.name,
    currentMaritalStatus: row.currentMaritalStatus,
  }));
}
