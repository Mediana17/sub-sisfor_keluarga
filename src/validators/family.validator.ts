import { z } from "zod";

function isValidIsoCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

function isoDateSchema(label: string) {
  return z
    .string({ required_error: `${label} wajib diisi.` })
    .trim()
    .min(1, `${label} wajib diisi.`)
    .refine(isValidIsoCalendarDate, {
      message: `${label} harus berupa tanggal valid berformat YYYY-MM-DD.`,
    });
}

const requiredNikSchema = z
  .string({ required_error: "NIK wajib diisi." })
  .trim()
  .regex(/^[0-9]{6,20}$/, "NIK wajib diisi dengan 6-20 digit angka.");

const optionalShortText = (maxLen: number) =>
  z
    .string()
    .trim()
    .max(maxLen, `Maksimal ${maxLen} karakter.`)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null));

const genderSchema = z.enum(["M", "F"]);
const maritalStatusSchema = z.enum(["Single", "Married", "Divorced", "Widowed"]);

const marriageChangeSchema = z.object({
  eventType: z.literal("Marriage"),
  familyCode: optionalShortText(32),
  spouseName: z
    .string({ required_error: "Nama pasangan wajib diisi." })
    .trim()
    .min(1, "Nama pasangan wajib diisi.")
    .max(150, "Nama pasangan maksimal 150 karakter."),
  spouseNik: requiredNikSchema,
  spouseGender: genderSchema.optional(),
  spouseBirthPlace: optionalShortText(100),
  spouseBirthDate: isoDateSchema("Tanggal lahir pasangan"),
  kkNumber: optionalShortText(32),
  marriageCertNumber: optionalShortText(64),
  eventDate: isoDateSchema("Tanggal pernikahan"),
});

const childBirthChangeSchema = z.object({
  eventType: z.literal("ChildBirth"),
  familyCode: optionalShortText(32),
  childName: z
    .string({ required_error: "Nama anak wajib diisi." })
    .trim()
    .min(1, "Nama anak wajib diisi.")
    .max(150, "Nama anak maksimal 150 karakter."),
  childNik: requiredNikSchema,
  childGender: genderSchema,
  childBirthPlace: optionalShortText(100),
  childBirthDate: isoDateSchema("Tanggal lahir anak"),
  relationLabel: optionalShortText(50),
  kkNumber: optionalShortText(32),
});

const divorceChangeSchema = z.object({
  eventType: z.literal("Divorce"),
  familyMemberId: z.coerce
    .number({ invalid_type_error: "Pasangan yang dipilih tidak valid." })
    .int("Pasangan yang dipilih tidak valid.")
    .positive("Pilih pasangan berstatus Aktif yang bercerai."),
  eventDate: isoDateSchema("Tanggal perceraian"),
});

const memberDeceasedChangeSchema = z.object({
  eventType: z.literal("MemberDeceased"),
  familyMemberId: z.coerce
    .number({
      invalid_type_error: "Anggota keluarga yang dipilih tidak valid.",
    })
    .int("Anggota keluarga yang dipilih tidak valid.")
    .positive("Pilih anggota keluarga berstatus Aktif."),
  eventDate: isoDateSchema("Tanggal meninggal dunia"),
});

const batchMemberItemSchema = z.object({
  familyCode: optionalShortText(32),
  nik: requiredNikSchema,
  relationType: z.enum(["Spouse", "Child"]),
  relationLabel: z
    .string({ required_error: "Hubungan dengan pegawai wajib diisi." })
    .trim()
    .min(1, "Hubungan dengan pegawai wajib diisi.")
    .max(50, "Hubungan maksimal 50 karakter."),
  name: z
    .string({ required_error: "Nama anggota keluarga wajib diisi." })
    .trim()
    .min(1, "Nama anggota keluarga wajib diisi.")
    .max(150, "Nama maksimal 150 karakter."),
  gender: genderSchema,
  birthPlace: z
    .string({ required_error: "Tempat lahir wajib diisi." })
    .trim()
    .min(1, "Tempat lahir wajib diisi.")
    .max(100, "Tempat lahir maksimal 100 karakter."),
  birthDate: isoDateSchema("Tanggal lahir"),
  maritalStatus: maritalStatusSchema,
  kkNumber: optionalShortText(32),
  marriageCertNumber: optionalShortText(64),
  eventDate: isoDateSchema("Tanggal peristiwa").optional(),
});

const batchAddChangeSchema = z.object({
  eventType: z.literal("BatchAdd"),
  familyCode: optionalShortText(32),
  kkNumber: optionalShortText(32),
  marriageCertNumber: optionalShortText(64),
  members: z
    .array(batchMemberItemSchema)
    .min(1, "Tambahkan minimal satu anggota keluarga.")
    .max(20),
});

export const familyMemberUpdateSchema = z.object({
  familyCode: optionalShortText(32),
  nik: requiredNikSchema,
  relationType: z.enum(["Spouse", "Child"]),
  relationLabel: z
    .string({ required_error: "Hubungan dengan pegawai wajib diisi." })
    .trim()
    .min(1, "Hubungan dengan pegawai wajib diisi.")
    .max(50, "Hubungan maksimal 50 karakter."),
  name: z
    .string({ required_error: "Nama anggota keluarga wajib diisi." })
    .trim()
    .min(1, "Nama anggota keluarga wajib diisi.")
    .max(150, "Nama maksimal 150 karakter."),
  gender: genderSchema,
  birthPlace: z
    .string({ required_error: "Tempat lahir wajib diisi." })
    .trim()
    .min(1, "Tempat lahir wajib diisi.")
    .max(100, "Tempat lahir maksimal 100 karakter."),
  birthDate: isoDateSchema("Tanggal lahir"),
  maritalStatus: maritalStatusSchema,
  kkNumber: optionalShortText(32),
  marriageCertNumber: optionalShortText(64),
  eventDate: isoDateSchema("Tanggal peristiwa"),
});

export const familyChangeSchema = z.discriminatedUnion("eventType", [
  marriageChangeSchema,
  childBirthChangeSchema,
  divorceChangeSchema,
  memberDeceasedChangeSchema,
  batchAddChangeSchema,
]);

export const employeeIdSchema = z.coerce
  .number({ invalid_type_error: "ID pegawai tidak valid." })
  .int("ID pegawai tidak valid.")
  .positive("ID pegawai tidak valid.");

export type FamilyChangeInput = z.infer<typeof familyChangeSchema>;
export type BatchMemberItemInput = z.infer<typeof batchMemberItemSchema>;
export type FamilyMemberUpdateInput = z.infer<typeof familyMemberUpdateSchema>;
