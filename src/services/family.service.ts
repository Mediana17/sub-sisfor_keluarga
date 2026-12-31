import { findEmployeeById } from "@/repositories/employee.repository";
import {
  createFamilyMemberWithLog,
  createFamilyMembersBatchWithLog,
  deactivateFamilyMemberWithLog,
  findFamilyChangeLogsByEmployeeId,
  findFamilyMemberById,
  findFamilyMembersByEmployeeId,
  updateFamilyMemberWithLog,
  type BatchMemberItemRecord,
  type CreateFamilyMemberInput,
  type DeactivateFamilyMemberInput,
  type UpdateFamilyMemberInput,
} from "@/repositories/family.repository";
import type {
  Employee,
  FamilyChangeLog,
  FamilyMember,
  FamilyOverview,
} from "@/types/domain";
import type {
  FamilyChangeInput,
  FamilyMemberUpdateInput,
} from "@/validators/family.validator";

export type FamilyServiceErrorCode =
  | "EMPLOYEE_NOT_FOUND"
  | "FAMILY_MEMBER_NOT_FOUND"
  | "ACTIVE_SPOUSE_EXISTS"
  | "MEMBER_ALREADY_INACTIVE"
  | "INVALID_DIVORCE_TARGET"
  | "NO_CHANGES";

export type FamilyOverviewResult =
  | { ok: true; overview: FamilyOverview }
  | {
      ok: false;
      code: "EMPLOYEE_NOT_FOUND";
      status: 404;
      message: string;
    };

export type FamilyMutationResult =
  | {
      ok: true;
      member: FamilyMember;
      log: FamilyChangeLog;
      overview: FamilyOverview;
    }
  | {
      ok: false;
      code: FamilyServiceErrorCode;
      status: 400 | 404 | 409;
      message: string;
    };

export interface FamilyServiceDeps {
  findEmployeeById?: (employeeId: number) => Promise<Employee | null>;
  findFamilyMembersByEmployeeId?: (
    employeeId: number
  ) => Promise<FamilyMember[]>;
  findFamilyMemberById?: (memberId: number) => Promise<FamilyMember | null>;
  findFamilyChangeLogsByEmployeeId?: (
    employeeId: number
  ) => Promise<FamilyChangeLog[]>;
  createFamilyMemberWithLog?: (
    input: CreateFamilyMemberInput
  ) => Promise<{ member: FamilyMember; log: FamilyChangeLog }>;
  createFamilyMembersBatchWithLog?: (
    employeeId: number,
    items: BatchMemberItemRecord[],
    recordedBy: string
  ) => Promise<{ members: FamilyMember[]; logs: FamilyChangeLog[] }>;
  deactivateFamilyMemberWithLog?: (
    input: DeactivateFamilyMemberInput
  ) => Promise<{ member: FamilyMember; log: FamilyChangeLog }>;
  updateFamilyMemberWithLog?: (
    input: UpdateFamilyMemberInput
  ) => Promise<{ member: FamilyMember; log: FamilyChangeLog }>;
}

/**
 * Counts active family dependents (Spouse and Child), excluding the Employee self-row.
 */
export function countActiveDependents(members: FamilyMember[]): number {
  return members.filter((member) => member.status === "Active").length;
}

/**
 * Retrieves an employee's family members, active dependents count, and audit logs.
 */
export async function getEmployeeFamilyOverview(
  employeeId: number,
  deps: FamilyServiceDeps = {}
): Promise<FamilyOverviewResult> {
  const getEmployee = deps.findEmployeeById ?? findEmployeeById;
  const getMembers =
    deps.findFamilyMembersByEmployeeId ?? findFamilyMembersByEmployeeId;
  const getLogs =
    deps.findFamilyChangeLogsByEmployeeId ?? findFamilyChangeLogsByEmployeeId;

  const employee = await getEmployee(employeeId);
  if (!employee) {
    return {
      ok: false,
      code: "EMPLOYEE_NOT_FOUND",
      status: 404,
      message: "Data pegawai tidak ditemukan.",
    };
  }

  const [familyMembers, changeLogs] = await Promise.all([
    getMembers(employeeId),
    getLogs(employeeId),
  ]);

  return {
    ok: true,
    overview: {
      employee,
      familyMembers,
      activeDependentsCount: countActiveDependents(familyMembers),
      changeLogs,
    },
  };
}

export async function updateFamilyMemberDetails(
  employeeId: number,
  familyMemberId: number,
  input: FamilyMemberUpdateInput,
  recordedBy: string,
  deps: FamilyServiceDeps = {}
): Promise<FamilyMutationResult> {
  const getEmployee = deps.findEmployeeById ?? findEmployeeById;
  const getMemberById = deps.findFamilyMemberById ?? findFamilyMemberById;
  const getMembers =
    deps.findFamilyMembersByEmployeeId ?? findFamilyMembersByEmployeeId;
  const getLogs =
    deps.findFamilyChangeLogsByEmployeeId ?? findFamilyChangeLogsByEmployeeId;
  const updateWithLog =
    deps.updateFamilyMemberWithLog ?? updateFamilyMemberWithLog;

  const employee = await getEmployee(employeeId);
  if (!employee) {
    return {
      ok: false,
      code: "EMPLOYEE_NOT_FOUND",
      status: 404,
      message: "Data pegawai tidak ditemukan.",
    };
  }

  const member = await getMemberById(familyMemberId);
  if (!member || member.employeeId !== employeeId) {
    return {
      ok: false,
      code: "FAMILY_MEMBER_NOT_FOUND",
      status: 404,
      message: "Data anggota keluarga tidak ditemukan untuk pegawai ini.",
    };
  }

  const previousValues: FamilyMemberUpdateInput = {
    familyCode: member.familyCode,
    nik: member.nik ?? "",
    relationType: member.relationType,
    relationLabel: member.relationLabel,
    name: member.name,
    gender: member.gender,
    birthPlace: member.birthPlace,
    birthDate: member.birthDate,
    maritalStatus: member.maritalStatus,
    kkNumber: member.kkNumber,
    marriageCertNumber: member.marriageCertNumber,
    eventDate: member.eventDate,
  };
  const fieldLabels: Record<keyof FamilyMemberUpdateInput, string> = {
    familyCode: "Kode Keluarga",
    nik: "NIK",
    relationType: "Jenis Hubungan",
    relationLabel: "Hubungan dengan Pegawai",
    name: "Nama",
    gender: "Jenis Kelamin",
    birthPlace: "Tempat Lahir",
    birthDate: "Tanggal Lahir",
    maritalStatus: "Status Pernikahan",
    kkNumber: "No. KK",
    marriageCertNumber: "No. Surat Nikah",
    eventDate: "Tanggal Peristiwa",
  };
  const changedFields = (
    Object.keys(fieldLabels) as (keyof FamilyMemberUpdateInput)[]
  ).filter((field) => previousValues[field] !== input[field]);

  if (changedFields.length === 0) {
    return {
      ok: false,
      code: "NO_CHANGES",
      status: 400,
      message: "Tidak ada perubahan data untuk disimpan.",
    };
  }

  if (
    member.status === "Active" &&
    input.relationType === "Spouse" &&
    member.relationType !== "Spouse"
  ) {
    const existingMembers = await getMembers(employeeId);
    const hasOtherActiveSpouse = existingMembers.some(
      (existing) =>
        existing.id !== member.id &&
        existing.relationType === "Spouse" &&
        existing.status === "Active"
    );
    if (hasOtherActiveSpouse) {
      return {
        ok: false,
        code: "ACTIVE_SPOUSE_EXISTS",
        status: 409,
        message:
          "Pegawai sudah memiliki pasangan berstatus Aktif. Koreksi jenis hubungan ditolak.",
      };
    }
  }

  const formatAuditValue = (value: string | null) =>
    value === null || value === "" ? "(kosong)" : JSON.stringify(value);
  const summary = `Koreksi data ${member.name}: ${changedFields
    .map(
      (field) =>
        `${fieldLabels[field]} ${formatAuditValue(previousValues[field])} -> ${formatAuditValue(input[field])}`
    )
    .join("; ")}`;
  const correctionDate = new Date().toISOString().slice(0, 10);

  const saved = await updateWithLog({
    employeeId,
    familyMemberId,
    ...input,
    correctionDate,
    summary,
    recordedBy,
  });
  const [familyMembers, changeLogs] = await Promise.all([
    getMembers(employeeId),
    getLogs(employeeId),
  ]);

  return {
    ok: true,
    member: saved.member,
    log: saved.log,
    overview: {
      employee,
      familyMembers,
      activeDependentsCount: countActiveDependents(familyMembers),
      changeLogs,
    },
  };
}

/**
 * Validates business rules and records a family status change or batch registration.
 */
export async function recordFamilyChange(
  employeeId: number,
  input: FamilyChangeInput,
  recordedBy: string,
  deps: FamilyServiceDeps = {}
): Promise<FamilyMutationResult> {
  const getEmployee = deps.findEmployeeById ?? findEmployeeById;
  const getMembers =
    deps.findFamilyMembersByEmployeeId ?? findFamilyMembersByEmployeeId;
  const getMemberById = deps.findFamilyMemberById ?? findFamilyMemberById;
  const getLogs =
    deps.findFamilyChangeLogsByEmployeeId ?? findFamilyChangeLogsByEmployeeId;
  const createWithLog =
    deps.createFamilyMemberWithLog ?? createFamilyMemberWithLog;
  const createBatchWithLog =
    deps.createFamilyMembersBatchWithLog ?? createFamilyMembersBatchWithLog;
  const deactivateWithLog =
    deps.deactivateFamilyMemberWithLog ?? deactivateFamilyMemberWithLog;

  const employee = await getEmployee(employeeId);
  if (!employee) {
    return {
      ok: false,
      code: "EMPLOYEE_NOT_FOUND",
      status: 404,
      message: "Data pegawai tidak ditemukan.",
    };
  }

  let saved: { member: FamilyMember; log: FamilyChangeLog };
  if (input.eventType === "BatchAdd") {
    const existingMembers = await getMembers(employeeId);
    const hasActiveSpouse = existingMembers.some(
      (m) => m.relationType === "Spouse" && m.status === "Active"
    );
    const newSpousesCount = input.members.filter(
      (m) => m.relationType === "Spouse"
    ).length;

    if ((hasActiveSpouse && newSpousesCount > 0) || newSpousesCount > 1) {
      return {
        ok: false,
        code: "ACTIVE_SPOUSE_EXISTS",
        status: 409,
        message:
          "Pegawai hanya dapat memiliki 1 pasangan berstatus Aktif. Catat perceraian atau kematian terlebih dahulu.",
      };
    }

    const batchItems: BatchMemberItemRecord[] = [];

    for (const item of input.members) {
      const eventType = item.relationType === "Spouse" ? "Marriage" : "ChildBirth";
      const eventDate = item.eventDate ?? item.birthDate;
      batchItems.push({
        familyCode: item.familyCode ?? null,
        nik: item.nik ?? null,
        relationType: item.relationType,
        relationLabel: item.relationLabel,
        name: item.name,
        gender: item.gender,
        birthPlace: item.birthPlace,
        birthDate: item.birthDate,
        maritalStatus: item.maritalStatus,
        kkNumber: item.kkNumber ?? input.kkNumber ?? null,
        marriageCertNumber:
          item.marriageCertNumber ?? input.marriageCertNumber ?? null,
        eventDate,
        eventType,
        summary:
          item.relationType === "Spouse"
            ? `Input pasangan (${item.relationLabel}): ${item.name}`
            : `Input anak (${item.relationLabel}): ${item.name}`,
      });
    }

    const batchSaved = await createBatchWithLog(
      employeeId,
      batchItems,
      recordedBy
    );
    saved = {
      member: batchSaved.members[batchSaved.members.length - 1],
      log: batchSaved.logs[batchSaved.logs.length - 1],
    };
  } else if (input.eventType === "Marriage") {
    const existingMembers = await getMembers(employeeId);
    const hasActiveSpouse = existingMembers.some(
      (m) => m.relationType === "Spouse" && m.status === "Active"
    );

    if (hasActiveSpouse) {
      return {
        ok: false,
        code: "ACTIVE_SPOUSE_EXISTS",
        status: 409,
        message:
          "Pegawai sudah memiliki pasangan berstatus Aktif. Catat perceraian atau kematian terlebih dahulu.",
      };
    }

    const defaultSpouseGender = employee.gender === "M" ? "F" : "M";
    const defaultRelationLabel = defaultSpouseGender === "F" ? "Istri" : "Suami";

    saved = await createWithLog({
      employeeId,
      familyCode: input.familyCode ?? null,
      nik: input.spouseNik ?? null,
      relationType: "Spouse",
      relationLabel: defaultRelationLabel,
      name: input.spouseName,
      gender: input.spouseGender ?? defaultSpouseGender,
      birthPlace: input.spouseBirthPlace ?? "",
      birthDate: input.spouseBirthDate,
      maritalStatus: "Married",
      kkNumber: input.kkNumber ?? null,
      marriageCertNumber: input.marriageCertNumber ?? null,
      eventDate: input.eventDate,
      eventType: "Marriage",
      summary: `Pernikahan dengan ${input.spouseName}`,
      recordedBy,
    });
  } else if (input.eventType === "ChildBirth") {
    saved = await createWithLog({
      employeeId,
      familyCode: input.familyCode ?? null,
      nik: input.childNik ?? null,
      relationType: "Child",
      relationLabel: input.relationLabel ?? "Anak",
      name: input.childName,
      gender: input.childGender ?? "M",
      birthPlace: input.childBirthPlace ?? "",
      birthDate: input.childBirthDate,
      maritalStatus: "Single",
      kkNumber: input.kkNumber ?? null,
      marriageCertNumber: null,
      eventDate: input.childBirthDate,
      eventType: "ChildBirth",
      summary: `Kelahiran anak: ${input.childName}`,
      recordedBy,
    });
  } else {
    const targetMember = await getMemberById(input.familyMemberId);
    if (!targetMember || targetMember.employeeId !== employeeId) {
      return {
        ok: false,
        code: "FAMILY_MEMBER_NOT_FOUND",
        status: 404,
        message: "Data anggota keluarga tidak ditemukan untuk pegawai ini.",
      };
    }

    if (targetMember.status !== "Active") {
      return {
        ok: false,
        code: "MEMBER_ALREADY_INACTIVE",
        status: 409,
        message: "Anggota keluarga tersebut sudah berstatus Tidak Aktif.",
      };
    }

    if (input.eventType === "Divorce" && targetMember.relationType !== "Spouse") {
      return {
        ok: false,
        code: "INVALID_DIVORCE_TARGET",
        status: 400,
        message:
          "Perceraian hanya dapat dicatat untuk anggota keluarga bertipe Pasangan.",
      };
    }

    const actionSummary =
      input.eventType === "Divorce"
        ? `Perceraian dengan pasangan: ${targetMember.name}`
        : `Kematian anggota keluarga: ${targetMember.name}`;

    saved = await deactivateWithLog({
      employeeId,
      familyMemberId: targetMember.id,
      eventDate: input.eventDate,
      eventType: input.eventType,
      summary: actionSummary,
      recordedBy,
    });
  }

  const [familyMembers, changeLogs] = await Promise.all([
    getMembers(employeeId),
    getLogs(employeeId),
  ]);

  return {
    ok: true,
    member: saved.member,
    log: saved.log,
    overview: {
      employee,
      familyMembers,
      activeDependentsCount: countActiveDependents(familyMembers),
      changeLogs,
    },
  };
}
