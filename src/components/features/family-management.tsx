"use client";

import {
  Fragment,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { FamilyBatchEntry } from "@/components/features/family-batch-entry";
import { FamilyMemberEditForm } from "@/components/features/family-member-edit-form";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-format";
import type {
  Employee,
  FamilyChangeLog,
  FamilyEventType,
  FamilyMember,
  FamilyOverview,
  FamilyRelationType,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface FamilyManagementProps {
  employee: Employee;
}

interface FamilyOverviewApiResponse {
  success: boolean;
  data?: FamilyOverview;
  error?: {
    code?: string;
    message?: string;
  };
}

interface FamilyMutationApiResponse {
  success: boolean;
  data?: {
    member: FamilyMember;
    log: FamilyChangeLog;
    overview: FamilyOverview;
  };
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

const EVENT_TYPE_OPTIONS: { value: FamilyEventType; label: string }[] = [
  { value: "Marriage", label: "Pernikahan" },
  { value: "ChildBirth", label: "Kelahiran Anak" },
  { value: "Divorce", label: "Perceraian" },
  { value: "MemberDeceased", label: "Kematian Anggota Keluarga" },
];

const EVENT_TYPE_LABELS: Record<FamilyEventType, string> = {
  RegisterSelf: "Registrasi Pegawai",
  Marriage: "Pernikahan",
  ChildBirth: "Kelahiran Anak",
  Divorce: "Perceraian",
  MemberDeceased: "Kematian Anggota Keluarga",
  MemberUpdated: "Koreksi Data Anggota",
};

const RELATION_LABELS: Record<FamilyRelationType, string> = {
  Spouse: "Pasangan",
  Child: "Anak",
};

const GENDER_LABELS: Record<Gender, string> = {
  M: "Laki-laki",
  F: "Perempuan",
};

const MARITAL_STATUS_LABELS: Record<MaritalStatus, string> = {
  Single: "Belum Menikah",
  Married: "Menikah",
  Divorced: "Cerai Hidup",
  Widowed: "Cerai Mati",
};

export function FamilyManagement({ employee }: FamilyManagementProps) {
  const router = useRouter();
  const [overview, setOverview] = useState<FamilyOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [eventType, setEventType] = useState<FamilyEventType>("Marriage");
  const [memberName, setMemberName] = useState("");
  const [memberNik, setMemberNik] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [childGender, setChildGender] = useState<Gender>("M");
  const [eventDate, setEventDate] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [editSuccess, setEditSuccess] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadFamilyData() {
      setIsLoading(true);
      setLoadError(null);
      setSubmitError(null);
      setSubmitSuccess(null);

      try {
        const response = await fetch(`/api/employees/${employee.id}/family`, {
          method: "GET",
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.status === 401) {
          router.push("/login");
          return;
        }
        if (response.status === 403) {
          router.push("/unauthorized");
          return;
        }

        const payload = (await response.json()) as FamilyOverviewApiResponse;
        if (!response.ok || !payload.success || !payload.data) {
          setLoadError(
            payload.error?.message ?? "Gagal memuat data keluarga pegawai."
          );
          return;
        }

        setOverview(payload.data);
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          setLoadError("Terjadi gangguan jaringan saat memuat data keluarga.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadFamilyData();
    return () => controller.abort();
  }, [employee.id, router]);

  const activeMembers = useMemo(
    () =>
      (overview?.familyMembers ?? []).filter(
        (member) => member.status === "Active"
      ),
    [overview]
  );

  const activeSpouses = useMemo(
    () => activeMembers.filter((member) => member.relationType === "Spouse"),
    [activeMembers]
  );

  const candidateMembers =
    eventType === "Divorce" ? activeSpouses : activeMembers;

  useEffect(() => {
    if (eventType === "Divorce" || eventType === "MemberDeceased") {
      setSelectedMemberId((prev) => {
        const stillValid = candidateMembers.some(
          (m) => String(m.id) === prev
        );
        return stillValid
          ? prev
          : candidateMembers[0]
            ? String(candidateMembers[0].id)
            : "";
      });
    }
  }, [eventType, candidateMembers]);

  function handleEventTypeChange(nextType: FamilyEventType) {
    setEventType(nextType);
    setMemberName("");
    setMemberNik("");
    setBirthDate("");
    setEventDate("");
    setSubmitError(null);
    setSubmitSuccess(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    let requestBody: Record<string, unknown>;

    if (eventType === "Marriage") {
      requestBody = {
        eventType: "Marriage",
        spouseName: memberName,
        spouseNik: memberNik,
        spouseBirthDate: birthDate,
        eventDate,
      };
    } else if (eventType === "ChildBirth") {
      requestBody = {
        eventType: "ChildBirth",
        childName: memberName,
        childNik: memberNik,
        childBirthDate: birthDate,
        childGender,
      };
    } else {
      requestBody = {
        eventType,
        familyMemberId: Number(selectedMemberId),
        eventDate,
      };
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(`/api/employees/${employee.id}/family`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (response.status === 403) {
        router.push("/unauthorized");
        return;
      }

      const payload = (await response.json()) as FamilyMutationApiResponse;
      if (!response.ok || !payload.success || !payload.data) {
        setSubmitError(
          payload.error?.message ?? "Gagal menyimpan perubahan status keluarga."
        );
        return;
      }

      setOverview(payload.data.overview);
      setMemberName("");
      setMemberNik("");
      setBirthDate("");
      setEventDate("");
      setSubmitSuccess(
        `Perubahan "${EVENT_TYPE_LABELS[eventType]}" berhasil dicatat.`
      );
    } catch {
      setSubmitError("Terjadi gangguan jaringan saat menyimpan data.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-6 text-sm text-slate-600">
        Memuat data keluarga dan riwayat perubahan...
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        role="alert"
        className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
      >
        {loadError}
      </div>
    );
  }

  const members = overview?.familyMembers ?? [];
  const logs = overview?.changeLogs ?? [];
  const activeCount = overview?.activeDependentsCount ?? 0;

  const isDeactivationBlocked =
    (eventType === "Divorce" && activeSpouses.length === 0) ||
    (eventType === "MemberDeceased" && activeMembers.length === 0);

  return (
    <div className="mt-6 space-y-6 border-t border-slate-200 pt-6">
      {/* Daftar Anggota Keluarga */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Daftar Anggota Keluarga
            </h3>
            <p className="text-xs text-slate-500">
              Data pasangan dan anak yang tercatat untuk {employee.name}.
            </p>
          </div>
          <span className="inline-flex items-center rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
            Jumlah Tanggungan Aktif: {activeCount}
          </span>
        </div>

        {editSuccess ? (
          <p
            role="status"
            className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {editSuccess}
          </p>
        ) : null}

        {members.length === 0 ? (
          <p className="mt-3 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-500">
            Belum ada anggota keluarga yang tercatat untuk pegawai ini.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Kode Keluarga</th>
                  <th className="px-4 py-2.5">NIK</th>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">Jenis Kelamin</th>
                  <th className="px-4 py-2.5">Tempat / Tanggal Lahir</th>
                  <th className="px-4 py-2.5">Status Pernikahan</th>
                  <th className="px-4 py-2.5">Hubungan</th>
                  <th className="px-4 py-2.5">No. KK</th>
                  <th className="px-4 py-2.5">No. Surat Nikah</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Tanggal Peristiwa</th>
                  <th className="px-4 py-2.5">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {members.map((member) => (
                  <Fragment key={member.id}>
                    <tr>
                      <td className="px-4 py-2.5 text-slate-700">
                        {member.familyCode ?? "-"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {member.nik ?? "-"}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">
                        {member.name}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {GENDER_LABELS[member.gender]}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {member.birthPlace} /{" "}
                        {formatDisplayDate(member.birthDate)}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {MARITAL_STATUS_LABELS[member.maritalStatus]}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {RELATION_LABELS[member.relationType]}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {member.kkNumber ?? "-"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {member.marriageCertNumber ?? "-"}
                      </td>
                      <td className="px-4 py-2.5">
                        <span
                          className={
                            member.status === "Active"
                              ? "inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700"
                              : "inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600"
                          }
                        >
                          {member.status === "Active"
                            ? "Aktif"
                            : "Tidak Aktif"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">
                        {formatDisplayDate(member.eventDate)}
                      </td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditSuccess(null);
                            setEditingMemberId((current) =>
                              current === member.id ? null : member.id
                            );
                          }}
                          className="rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                        >
                          {editingMemberId === member.id ? "Tutup" : "Edit"}
                        </button>
                      </td>
                    </tr>
                    {editingMemberId === member.id ? (
                      <tr>
                        <td colSpan={12} className="p-3">
                          <FamilyMemberEditForm
                            employee={employee}
                            member={member}
                            onCancel={() => setEditingMemberId(null)}
                            onSaved={(updatedOverview) => {
                              setOverview(updatedOverview);
                              setEditingMemberId(null);
                              setEditSuccess(
                                `Koreksi data ${member.name} berhasil disimpan dan dicatat di audit trail.`
                              );
                            }}
                          />
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FamilyBatchEntry
        key={employee.id}
        employee={employee}
        onSaved={setOverview}
      />

      {/* Form Perubahan Status Keluarga */}
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-5">
        <h3 className="text-base font-bold text-slate-900">
          Catat Perubahan Status Keluarga
        </h3>
        <p className="mt-0.5 text-xs text-slate-600">
          Pilih jenis peristiwa keluarga; kolom wajib akan menyesuaikan secara
          otomatis.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {submitError}
            </div>
          ) : null}

          {submitSuccess ? (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              {submitSuccess}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="event-type"
              className="block text-sm font-medium text-slate-700"
            >
              Jenis Perubahan
            </label>
            <select
              id="event-type"
              name="eventType"
              value={eventType}
              onChange={(e) =>
                handleEventTypeChange(e.target.value as FamilyEventType)
              }
              disabled={isSubmitting}
              className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
            >
              {EVENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {eventType === "Marriage" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="spouse-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Nama Pasangan *
                </label>
                <input
                  id="spouse-name"
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Nama lengkap pasangan"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="spouse-nik"
                  className="block text-sm font-medium text-slate-700"
                >
                  NIK Pasangan *
                </label>
                <input
                  id="spouse-nik"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6,20}"
                  value={memberNik}
                  onChange={(e) => setMemberNik(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="6-20 digit angka"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="spouse-birth-date"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tanggal Lahir Pasangan *
                </label>
                <input
                  id="spouse-birth-date"
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  disabled={isSubmitting}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="marriage-date"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tanggal Pernikahan *
                </label>
                <input
                  id="marriage-date"
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  disabled={isSubmitting}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          {eventType === "ChildBirth" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="child-name"
                  className="block text-sm font-medium text-slate-700"
                >
                  Nama Anak *
                </label>
                <input
                  id="child-name"
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Nama lengkap anak"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="child-nik"
                  className="block text-sm font-medium text-slate-700"
                >
                  NIK Anak *
                </label>
                <input
                  id="child-nik"
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6,20}"
                  value={memberNik}
                  onChange={(e) => setMemberNik(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="6-20 digit angka"
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="child-gender"
                  className="block text-sm font-medium text-slate-700"
                >
                  Jenis Kelamin Anak *
                </label>
                <select
                  id="child-gender"
                  required
                  value={childGender}
                  onChange={(e) => setChildGender(e.target.value as Gender)}
                  disabled={isSubmitting}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                >
                  <option value="M">Laki-laki</option>
                  <option value="F">Perempuan</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="child-birth-date"
                  className="block text-sm font-medium text-slate-700"
                >
                  Tanggal Lahir Anak *
                </label>
                <input
                  id="child-birth-date"
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  disabled={isSubmitting}
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                />
              </div>
            </div>
          ) : null}

          {eventType === "Divorce" || eventType === "MemberDeceased" ? (
            isDeactivationBlocked ? (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {eventType === "Divorce"
                  ? "Tidak ada pasangan berstatus Aktif untuk dicatat perceraiannya."
                  : "Tidak ada anggota keluarga berstatus Aktif."}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="target-member"
                    className="block text-sm font-medium text-slate-700"
                  >
                    {eventType === "Divorce"
                      ? "Pilih Pasangan Aktif *"
                      : "Pilih Anggota Keluarga Aktif *"}
                  </label>
                  <select
                    id="target-member"
                    value={selectedMemberId}
                    onChange={(e) => setSelectedMemberId(e.target.value)}
                    disabled={isSubmitting}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  >
                    {candidateMembers.map((member) => (
                      <option key={member.id} value={String(member.id)}>
                        {member.name} ({RELATION_LABELS[member.relationType]})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="deactivation-date"
                    className="block text-sm font-medium text-slate-700"
                  >
                    {eventType === "Divorce"
                      ? "Tanggal Perceraian *"
                      : "Tanggal Meninggal Dunia *"}
                  </label>
                  <input
                    id="deactivation-date"
                    type="date"
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    disabled={isSubmitting}
                    className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
                  />
                </div>
              </div>
            )
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting || isDeactivationBlocked}
              className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 focus:ring-2 focus:ring-teal-600/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>

      {/* Log Perubahan (Audit Trail) */}
      <div>
        <h3 className="text-base font-bold text-slate-900">
          Log Perubahan Keluarga (Audit Trail)
        </h3>
        {logs.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">
            Belum ada riwayat perubahan yang tercatat.
          </p>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {logs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {EVENT_TYPE_LABELS[log.eventType]}
                  </span>
                  <p className="mt-1 font-medium text-slate-900">
                    {log.summary}
                  </p>
                  <p className="text-xs text-slate-500">
                    {log.eventType === "MemberUpdated"
                      ? "Tanggal koreksi: "
                      : "Tanggal peristiwa: "}
                    {formatDisplayDate(log.eventDate)} ·
                    Dicatat oleh @{log.recordedBy}
                  </p>
                </div>
                <span className="text-xs text-slate-500">
                  {formatDisplayDateTime(log.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
