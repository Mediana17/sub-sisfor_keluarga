"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FamilyManagement } from "@/components/features/family-management";
import { formatDisplayDate } from "@/lib/date-format";
import type {
  Employee,
  EmployeeQuickSelectOption,
  Gender,
  MaritalStatus,
} from "@/types/domain";

interface EmployeeApiResponse {
  success: boolean;
  data?: {
    employee: Employee;
  };
  error?: {
    code?: string;
    message?: string;
    details?: Record<string, string[]>;
  };
}

interface EmployeeListApiResponse {
  success: boolean;
  data?: {
    employees: EmployeeQuickSelectOption[];
  };
  error?: {
    message?: string;
  };
}

const GENDER_LABELS: Record<Gender, string> = {
  M: "Laki-laki",
  F: "Perempuan",
};

const MARITAL_STATUS_LABELS: Record<MaritalStatus, string> = {
  Single: "Belum Menikah",
  Married: "Menikah",
  Divorced: "Cerai",
  Widowed: "Cerai Mati",
};

export function EmployeeLookup({
  showFamilyManagement = true,
}: {
  showFamilyManagement?: boolean;
}) {
  const router = useRouter();
  const [nipInput, setNipInput] = useState("");
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [employees, setEmployees] = useState<EmployeeQuickSelectOption[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(true);
  const [employeeListError, setEmployeeListError] = useState<string | null>(
    null
  );

  async function searchEmployee(nip: string) {
    const trimmedNip = nip.trim();
    setErrorMessage(null);
    setEmployee(null);

    if (!trimmedNip) {
      setErrorMessage("NIP wajib diisi.");
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `/api/employees?nip=${encodeURIComponent(trimmedNip)}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (response.status === 403) {
        router.push("/unauthorized");
        router.refresh();
        return;
      }

      const payload = (await response.json()) as EmployeeApiResponse;

      if (!response.ok || !payload.success || !payload.data?.employee) {
        setErrorMessage(
          payload.error?.message ?? "Data pegawai tidak dapat ditemukan."
        );
        return;
      }

      setEmployee(payload.data.employee);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat mencari data pegawai.");
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await searchEmployee(nipInput);
  }

  useEffect(() => {
    async function loadEmployees() {
      try {
        const response = await fetch("/api/employees", {
          method: "GET",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.push("/login");
          router.refresh();
          return;
        }

        if (response.status === 403) {
          router.push("/unauthorized");
          router.refresh();
          return;
        }

        const payload = (await response.json()) as EmployeeListApiResponse;
        if (!response.ok || !payload.success || !payload.data?.employees) {
          setEmployeeListError(
            payload.error?.message ?? "Daftar pegawai tidak dapat dimuat."
          );
          return;
        }

        setEmployees(payload.data.employees);
      } catch {
        setEmployeeListError(
          "Terjadi gangguan jaringan saat memuat daftar pegawai."
        );
      } finally {
        setIsLoadingEmployees(false);
      }
    }

    void loadEmployees();
  }, [router]);

  return (
    <section className="mt-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Pencarian Data Pegawai (NIP)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Masukkan NIP pegawai untuk menarik data dasar dari Sub-Sisfor
          Personalia secara read-only.
        </p>
      </div>

      <div className="mt-4">
        <label
          htmlFor="employee-quick-select"
          className="mb-1.5 block text-sm font-medium text-slate-700"
        >
          Pilih cepat pegawai
        </label>
        <select
          id="employee-quick-select"
          value=""
          disabled={isLoadingEmployees || isSearching || employees.length === 0}
          onChange={(event) => {
            const selectedNip = event.target.value;
            if (!selectedNip) {
              return;
            }
            setNipInput(selectedNip);
            void searchEmployee(selectedNip);
          }}
          className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none disabled:bg-slate-100"
        >
          <option value="">
            {isLoadingEmployees
              ? "Memuat daftar pegawai..."
              : employees.length > 0
                ? "Pilih NIP — nama pegawai"
                : "Belum ada pegawai untuk dipilih"}
          </option>
          {employees.map((option) => (
            <option key={option.nip} value={option.nip}>
              {option.nip} — {option.name} (
              {MARITAL_STATUS_LABELS[option.currentMaritalStatus] ??
                option.currentMaritalStatus}
              )
            </option>
          ))}
        </select>
        {employeeListError ? (
          <p role="alert" className="mt-1.5 text-sm text-red-700">
            {employeeListError}
          </p>
        ) : null}
      </div>

      <p className="mt-4 text-sm font-medium text-slate-700">
        Atau masukkan NIP secara manual
      </p>
      <form
        onSubmit={handleSearch}
        className="mt-4 flex flex-col gap-3 sm:flex-row"
        noValidate
      >
        <div className="flex-1">
          <label htmlFor="nip-input" className="sr-only">
            NIP Pegawai
          </label>
          <input
            id="nip-input"
            name="nip"
            type="text"
            value={nipInput}
            onChange={(e) => setNipInput(e.target.value)}
            disabled={isSearching}
            placeholder="Masukkan NIP pegawai (contoh: P001)"
            className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none disabled:bg-slate-100"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 focus:ring-2 focus:ring-teal-600/30 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSearching ? "Mencari..." : "Cari Pegawai"}
        </button>
      </form>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      ) : null}

      {employee ? (
        <div className="mt-6 rounded-lg border border-teal-200 bg-teal-50/40 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal-200/70 pb-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Data Pegawai Ditemukan
              </p>
              <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                {employee.name}
              </h3>
            </div>
            <span className="inline-flex items-center rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
              NIP: {employee.nip}
            </span>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">NIK</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                {employee.nik ?? "Belum tersedia"}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">
                Jenis Kelamin
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                {GENDER_LABELS[employee.gender] ?? employee.gender}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">
                Status Perkawinan Saat Ini
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                {MARITAL_STATUS_LABELS[employee.currentMaritalStatus] ??
                  employee.currentMaritalStatus}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">Hubungan</dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                Pegawai
              </dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-slate-500">
                Tempat / Tanggal Lahir
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                {employee.birthPlace}, {formatDisplayDate(employee.birthDate)}
              </dd>
            </div>
          </dl>
        </div>
      ) : null}

      {employee && showFamilyManagement ? (
        <FamilyManagement employee={employee} />
      ) : null}
    </section>
  );
}
