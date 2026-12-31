"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type {
  Employee,
  FamilyMember,
  FamilyOverview,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface FamilyMemberEditFormProps {
  employee: Employee;
  member: FamilyMember;
  onCancel: () => void;
  onSaved: (overview: FamilyOverview) => void;
}

interface FamilyMemberEditValues {
  familyCode: string;
  nik: string;
  relationType: "Spouse" | "Child";
  relationLabel: string;
  name: string;
  gender: Gender;
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus;
  kkNumber: string;
  marriageCertNumber: string;
  eventDate: string;
}

interface FamilyMemberEditResponse {
  success: boolean;
  data?: {
    overview: FamilyOverview;
  };
  error?: {
    message?: string;
  };
}

const MARITAL_STATUSES: { value: MaritalStatus; label: string }[] = [
  { value: "Single", label: "Belum Menikah" },
  { value: "Married", label: "Menikah" },
  { value: "Divorced", label: "Cerai Hidup" },
  { value: "Widowed", label: "Cerai Mati" },
];

const FIELD_CLASS =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none disabled:bg-slate-100";

export function FamilyMemberEditForm({
  employee,
  member,
  onCancel,
  onSaved,
}: FamilyMemberEditFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<FamilyMemberEditValues>({
    familyCode: member.familyCode ?? "",
    nik: member.nik ?? "",
    relationType: member.relationType,
    relationLabel: member.relationLabel,
    name: member.name,
    gender: member.gender,
    birthPlace: member.birthPlace,
    birthDate: member.birthDate,
    maritalStatus: member.maritalStatus,
    kkNumber: member.kkNumber ?? "",
    marriageCertNumber: member.marriageCertNumber ?? "",
    eventDate: member.eventDate,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function updateField<K extends keyof FamilyMemberEditValues>(
    field: K,
    value: FamilyMemberEditValues[K]
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrorMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(
        `/api/employees/${employee.id}/family/${member.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        }
      );

      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (response.status === 403) {
        router.push("/unauthorized");
        return;
      }

      const payload = (await response.json()) as FamilyMemberEditResponse;
      if (!response.ok || !payload.success || !payload.data?.overview) {
        setErrorMessage(
          payload.error?.message ?? "Gagal mengoreksi data anggota keluarga."
        );
        return;
      }

      onSaved(payload.data.overview);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat mengoreksi data.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="min-w-[680px] rounded-xl border border-teal-200 bg-teal-50/50 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            Koreksi data {member.name}
          </h4>
          <p className="mt-1 text-xs text-slate-600">
            Status anggota tidak dapat diubah di sini; gunakan pencatatan
            peristiwa keluarga untuk mengubah status.
          </p>
        </div>
        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
          Status: {member.status === "Active" ? "Aktif" : "Tidak Aktif"}
        </span>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {errorMessage}
        </p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs font-medium text-slate-700">
          Kode Keluarga
          <input
            maxLength={32}
            value={values.familyCode}
            onChange={(event) => updateField("familyCode", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          NIK *
          <input
            required
            inputMode="numeric"
            maxLength={20}
            value={values.nik}
            onChange={(event) => updateField("nik", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Nama *
          <input
            required
            maxLength={150}
            value={values.name}
            onChange={(event) => updateField("name", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Jenis Hubungan *
          <select
            value={values.relationType}
            onChange={(event) => {
              const relationType = event.target.value as "Spouse" | "Child";
              const relationLabel =
                relationType === "Spouse"
                  ? employee.gender === "M"
                    ? "Istri"
                    : "Suami"
                  : "Anak ke 1";
              setValues((current) => ({
                ...current,
                relationType,
                relationLabel,
              }));
              setErrorMessage(null);
            }}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          >
            <option value="Spouse">Pasangan</option>
            <option value="Child">Anak</option>
          </select>
        </label>

        <label className="text-xs font-medium text-slate-700">
          Hubungan dengan Pegawai *
          <input
            required
            maxLength={50}
            value={values.relationLabel}
            onChange={(event) =>
              updateField("relationLabel", event.target.value)
            }
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Jenis Kelamin *
          <select
            value={values.gender}
            onChange={(event) =>
              updateField("gender", event.target.value as Gender)
            }
            disabled={isSubmitting}
            className={FIELD_CLASS}
          >
            <option value="M">Laki-laki</option>
            <option value="F">Perempuan</option>
          </select>
        </label>

        <label className="text-xs font-medium text-slate-700">
          Tempat Lahir *
          <input
            required
            maxLength={100}
            value={values.birthPlace}
            onChange={(event) => updateField("birthPlace", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Tanggal Lahir *
          <input
            required
            type="date"
            value={values.birthDate}
            onChange={(event) => updateField("birthDate", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Status Pernikahan *
          <select
            value={values.maritalStatus}
            onChange={(event) =>
              updateField(
                "maritalStatus",
                event.target.value as MaritalStatus
              )
            }
            disabled={isSubmitting}
            className={FIELD_CLASS}
          >
            {MARITAL_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs font-medium text-slate-700">
          No. KK
          <input
            maxLength={32}
            value={values.kkNumber}
            onChange={(event) => updateField("kkNumber", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          No. Surat Nikah
          <input
            maxLength={64}
            value={values.marriageCertNumber}
            onChange={(event) =>
              updateField("marriageCertNumber", event.target.value)
            }
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>

        <label className="text-xs font-medium text-slate-700">
          Tanggal Peristiwa *
          <input
            required
            type="date"
            value={values.eventDate}
            onChange={(event) => updateField("eventDate", event.target.value)}
            disabled={isSubmitting}
            className={FIELD_CLASS}
          />
        </label>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Menyimpan..." : "Simpan Koreksi"}
        </button>
      </div>
    </form>
  );
}
