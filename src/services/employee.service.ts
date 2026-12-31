import {
  findAllEmployees,
  findEmployeeByNip,
} from "@/repositories/employee.repository";
import type { Employee, EmployeeQuickSelectOption } from "@/types/domain";

export type EmployeeLookupResult =
  | { ok: true; employee: Employee }
  | {
      ok: false;
      code: "EMPLOYEE_NOT_FOUND";
      status: 404;
      message: string;
    };

export interface EmployeeServiceDeps {
  findEmployeeByNip?: (nip: string) => Promise<Employee | null>;
  findAllEmployees?: () => Promise<EmployeeQuickSelectOption[]>;
}

export async function listEmployeesForQuickSelect(
  deps: EmployeeServiceDeps = {}
): Promise<EmployeeQuickSelectOption[]> {
  const fetchEmployees = deps.findAllEmployees ?? findAllEmployees;
  return fetchEmployees();
}

/**
 * Retrieves read-only basic employee profile by NIP from Sub-Sisfor Personalia.
 */
export async function lookupEmployeeByNip(
  nip: string,
  deps: EmployeeServiceDeps = {}
): Promise<EmployeeLookupResult> {
  const fetchEmployee = deps.findEmployeeByNip ?? findEmployeeByNip;
  const employee = await fetchEmployee(nip);

  if (!employee) {
    return {
      ok: false,
      code: "EMPLOYEE_NOT_FOUND",
      status: 404,
      message: `Data pegawai dengan NIP "${nip}" tidak ditemukan.`,
    };
  }

  return {
    ok: true,
    employee,
  };
}
