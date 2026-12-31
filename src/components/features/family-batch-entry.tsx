"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type {
  Employee,
  FamilyOverview,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface FamilyBatchEntryProps {
  employee: Employee;
  onSaved: (overview: FamilyOverview) => void;
}

interface FamilyMemberDraft {
  id: number;
  familyCode: string;
  nik: string;
  relationType: "Spouse" | "Child";
  relationLabel: string;
  name: string;
  gender: Gender | "";
  birthPlace: string;
  birthDate: string;
  maritalStatus: MaritalStatus | "";
  kkNumber: string;
  marriageCertNumber: string;
  eventDate: string;
}

interface BatchSaveResponse {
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

export function FamilyBatchEntry({
  employee,
  onSaved,
}: FamilyBatchEntryProps) {
  const router = useRouter();
  const [members, setMembers] = useState<FamilyMemberDraft[]>([]);
  const [nextRowId, setNextRowId] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  function addMemberRow() {
    const childCount = members.filter(
      (member) => member.relationType === "Child"
    ).length;
    setMembers((current) => [
      ...current,
      {
        id: nextRowId,
        familyCode: "",
        nik: "",
        relationType: "Child",
        relationLabel: `Anak ke ${childCount + 1}`,
        name: "",
        gender: "",
        birthPlace: "",
        birthDate: "",
        maritalStatus: "Single",
        kkNumber: "",
        marriageCertNumber: "",
        eventDate: new Date().toISOString().slice(0, 10),
      },
    ]);
    setNextRowId((id) => id + 1);
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function updateMember<K extends keyof Omit<FamilyMemberDraft, "id">>(
    id: number,
    field: K,
    value: FamilyMemberDraft[K]
  ) {
    setMembers((current) =>
      current.map((member) =>
        member.id === id ? { ...member, [field]: value } : member
      )
    );
    setErrorMessage(null);
  }

  function removeMemberRow(id: number) {
    setMembers((current) => current.filter((member) => member.id !== id));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (members.length === 0) {
      setErrorMessage(
        "Tambahkan minimal satu anggota keluarga sebelum menyimpan."
      );
      return;
    }

    const invalidMemberNik = members.find(
      (member) => !/^[0-9]{6,20}$/.test(member.nik.trim())
    );
    if (invalidMemberNik) {
      setErrorMessage(
        "NIK setiap anggota keluarga wajib diisi dengan 6-20 digit angka."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/employees/${employee.id}/family`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType: "BatchAdd",
          members: members.map((member) => ({
            familyCode: member.familyCode,
            nik: member.nik,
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
          })),
        }),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (response.status === 403) {
        router.push("/unauthorized");
        return;
      }

      const payload = (await response.json()) as BatchSaveResponse;
      if (!response.ok || !payload.success || !payload.data?.overview) {
        setErrorMessage(
          payload.error?.message ?? "Gagal menyimpan data keluarga."
        );
        return;
      }

      onSaved(payload.data.overview);
      setMembers([]);
      setSuccessMessage("Data keluarga berhasil disimpan.");
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat menyimpan data keluarga.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h3 className="text-base font-bold text-slate-900">
        Input Data Keluarga (Add / Save)
      </h3>
      <p className="mt-1 text-xs text-slate-600">
        Data pegawai hanya dibaca dari Personalia. Tambahkan pasangan atau anak
        yang tercantum pada KK/akta, lalu simpan sekaligus.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}
        {successMessage ? (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {successMessage}
          </p>
        ) : null}

        {members.map((member, index) => (
          <fieldset
            key={member.id}
            className="space-y-3 rounded-lg border border-slate-200 p-4"
          >
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Anggota keluarga {index + 1}
            </legend>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <label className="text-xs font-medium text-slate-600">
                Hubungan
                <select
                  value={member.relationType}
                  onChange={(event) => {
                    const relationType = event.target.value as
                      | "Spouse"
                      | "Child";
                    const relationLabel =
                      relationType === "Spouse"
                        ? employee.gender === "M"
                          ? "Istri"
                          : "Suami"
                        : `Anak ke ${
                            members.filter(
                              (item) => item.relationType === "Child"
                            ).length
                          }`;
                    updateMember(member.id, "relationType", relationType);
                    updateMember(member.id, "relationLabel", relationLabel);
                  }}
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Spouse">Pasangan</option>
                  <option value="Child">Anak</option>
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600">
                Hubungan dengan pegawai
                <input
                  required
                  value={member.relationLabel}
                  onChange={(event) =>
                    updateMember(member.id, "relationLabel", event.target.value)
                  }
                  disabled={isSubmitting}
                  placeholder="Istri / Suami / Anak ke 1"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Kode Keluarga
                <input
                  value={member.familyCode}
                  onChange={(event) =>
                    updateMember(member.id, "familyCode", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                NIK
                <input
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6,20}"
                  value={member.nik}
                  onChange={(event) =>
                    updateMember(member.id, "nik", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Nama *
                <input
                  required
                  value={member.name}
                  onChange={(event) =>
                    updateMember(member.id, "name", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Jenis Kelamin *
                <select
                  required
                  value={member.gender}
                  onChange={(event) =>
                    updateMember(
                      member.id,
                      "gender",
                      event.target.value as Gender | ""
                    )
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Pilih jenis kelamin</option>
                  <option value="M">Laki-laki</option>
                  <option value="F">Perempuan</option>
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600">
                Tempat Lahir *
                <input
                  required
                  value={member.birthPlace}
                  onChange={(event) =>
                    updateMember(member.id, "birthPlace", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Tanggal Lahir *
                <input
                  required
                  type="date"
                  value={member.birthDate}
                  onChange={(event) =>
                    updateMember(member.id, "birthDate", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Status Pernikahan *
                <select
                  required
                  value={member.maritalStatus}
                  onChange={(event) =>
                    updateMember(
                      member.id,
                      "maritalStatus",
                      event.target.value as MaritalStatus | ""
                    )
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Pilih status</option>
                  {MARITAL_STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-medium text-slate-600">
                No. KK
                <input
                  value={member.kkNumber}
                  onChange={(event) =>
                    updateMember(member.id, "kkNumber", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                No. Surat Nikah
                <input
                  value={member.marriageCertNumber}
                  onChange={(event) =>
                    updateMember(
                      member.id,
                      "marriageCertNumber",
                      event.target.value
                    )
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>

              <label className="text-xs font-medium text-slate-600">
                Tanggal Peristiwa
                <input
                  type="date"
                  value={member.eventDate}
                  onChange={(event) =>
                    updateMember(member.id, "eventDate", event.target.value)
                  }
                  disabled={isSubmitting}
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => removeMemberRow(member.id)}
              disabled={isSubmitting}
              className="text-sm font-medium text-red-700 hover:text-red-800 disabled:opacity-50"
            >
              Hapus baris
            </button>
          </fieldset>
        ))}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={addMemberRow}
            disabled={isSubmitting || members.length >= 20}
            className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-50"
          >
            + Add Anggota
          </button>
          <button
            type="submit"
            disabled={isSubmitting || members.length === 0}
            className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Menyimpan..." : "Save Semua Data"}
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Maksimal 20 anggota dalam satu kali penyimpanan. Data yang berhasil
          disimpan tercatat di audit trail.
        </p>
      </form>
    </section>
  );
}
