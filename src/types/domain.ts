export type Gender = "M" | "F";

export type MaritalStatus = "Single" | "Married" | "Divorced" | "Widowed";

export type FamilyRelationType = "Spouse" | "Child";

export type FamilyMemberStatus = "Active" | "Inactive";

export type FamilyEventType =
  | "RegisterSelf"
  | "Marriage"
  | "ChildBirth"
  | "Divorce"
  | "MemberDeceased"
  | "MemberUpdated";

export interface Employee {
  id: number;
  nip: string;
  nik: string | null;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  currentMaritalStatus: MaritalStatus;
}

export interface EmployeeQuickSelectOption {
  nip: string;
  name: string;
  currentMaritalStatus: MaritalStatus;
}

export const OFFICER_ROLE = "Divisi Keluarga" as const;

export interface InternalUser {
  id: number;
  username: string;
  passwordHash: string;
  fullName: string;
  role: string;
  isActive: boolean;
}

export interface AuthenticatedUser {
  id: number;
  username: string;
  fullName: string;
  role: string;
}

export interface SessionPayload {
  sub: number;
  username: string;
  fullName: string;
  role: string;
  iat: number;
  exp: number;
}

export interface FamilyMember {
  id: number;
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
  status: FamilyMemberStatus;
  eventDate: string;
  createdAt: string;
}

export interface FamilyChangeLog {
  id: number;
  employeeId: number;
  familyMemberId: number | null;
  eventType: FamilyEventType;
  eventDate: string;
  summary: string;
  recordedBy: string;
  createdAt: string;
}

export interface FamilyOverview {
  employee: Employee;
  familyMembers: FamilyMember[];
  activeDependentsCount: number;
  changeLogs: FamilyChangeLog[];
}

export interface MonthlyExportSummaryRecord {
  nip: string;
  name: string;
  currentMaritalStatus: MaritalStatus;
  activeSpouseCount: number;
  activeChildCount: number;
  activeDependentsCount: number;
  lastUpdatedAt: string;
}

export interface MonthlyExportRow {
  nip: string;
  name: string;
  familyStatus: string;
  activeDependentsCount: number;
  lastUpdatedAt: string;
}

export interface BpjsFamilyReportRecord {
  familyCode: string | null;
  nip: string;
  nik: string | null;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  relationLabel: string;
  kkNumber: string | null;
  marriageCertNumber: string | null;
  status: FamilyMemberStatus;
  updatedAt: string;
}

export interface FamilyReportOverview {
  payrollSummary: MonthlyExportRow[];
  bpjsDetails: BpjsFamilyReportRecord[];
}
