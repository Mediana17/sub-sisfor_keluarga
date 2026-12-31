import { formatDisplayDate, formatDisplayDateTime } from "@/lib/date-format";
import { getFamilyReportOverview } from "@/services/export.service";
import type { MaritalStatus } from "@/types/domain";

const MARITAL_STATUS_LABELS: Record<MaritalStatus, string> = {
  Single: "Belum Menikah",
  Married: "Menikah",
  Divorced: "Cerai Hidup",
  Widowed: "Cerai Mati",
};

export async function FamilyReport() {
  let report;
  try {
    report = await getFamilyReportOverview();
  } catch (error) {
    console.error("Failed to load family report.", error);
    return (
      <section
        role="alert"
        className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
      >
        Laporan pegawai dan keluarga tidak dapat dimuat. Silakan coba lagi nanti.
      </section>
    );
  }

  const missingNips = [
    ...new Set(
      report.bpjsDetails
        .filter((row) => !row.nik?.trim())
        .map((row) => row.nip)
    ),
  ];

  return (
    <section className="mt-6 space-y-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
      <div>
        <h2 className="text-base font-bold text-slate-900">
          Laporan Pegawai &amp; Keluarga
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Rekap tanggungan untuk Penggajian dan daftar peserta aktif untuk BPJS.
        </p>
      </div>

      {missingNips.length > 0 ? (
        <p
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          Ekspor BPJS belum tersedia karena NIK belum lengkap untuk NIP:{" "}
          {missingNips.join(", ")}. Perbarui NIK pegawai di Personalia atau
          lengkapi NIK anggota keluarga sebelum mengekspor.
        </p>
      ) : null}

      <div>
        <h3 className="text-sm font-semibold text-slate-800">
          Rekap Penggajian
        </h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-2.5">NIP</th>
                <th className="px-4 py-2.5">Nama</th>
                <th className="px-4 py-2.5">Status Keluarga</th>
                <th className="px-4 py-2.5">Tanggungan Aktif</th>
                <th className="px-4 py-2.5">Update Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.payrollSummary.map((row) => (
                <tr key={row.nip}>
                  <td className="whitespace-nowrap px-4 py-2.5">{row.nip}</td>
                  <td className="px-4 py-2.5">{row.name}</td>
                  <td className="px-4 py-2.5">{row.familyStatus}</td>
                  <td className="px-4 py-2.5">
                    {row.activeDependentsCount}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.lastUpdatedAt}
                  </td>
                </tr>
              ))}
              {report.payrollSummary.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-5 text-center text-slate-500"
                  >
                    Belum ada data pegawai.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-slate-800">
          Detail Peserta BPJS
        </h3>
        <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Kode Keluarga</th>
                <th className="px-4 py-2.5">NIP</th>
                <th className="px-4 py-2.5">NIK</th>
                <th className="px-4 py-2.5">Nama</th>
                <th className="px-4 py-2.5">Jenis Kelamin</th>
                <th className="px-4 py-2.5">Tempat Lahir</th>
                <th className="px-4 py-2.5">Tanggal Lahir</th>
                <th className="px-4 py-2.5">Status Pernikahan</th>
                <th className="px-4 py-2.5">Hubungan</th>
                <th className="px-4 py-2.5">No. KK</th>
                <th className="px-4 py-2.5">No. Surat Nikah</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Update Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.bpjsDetails.map((row, index) => (
                <tr key={`${row.nip}-${row.relationLabel}-${index}`}>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.familyCode ?? "-"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">{row.nip}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.nik ?? "-"}
                  </td>
                  <td className="px-4 py-2.5">{row.name}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.gender === "M" ? "Laki-laki" : "Perempuan"}
                  </td>
                  <td className="px-4 py-2.5">{row.birthPlace}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {formatDisplayDate(row.birthDate)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {MARITAL_STATUS_LABELS[row.maritalStatus]}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.relationLabel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.kkNumber ?? "-"}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {row.marriageCertNumber ?? "-"}
                  </td>
                  <td className="px-4 py-2.5">Aktif</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    {formatDisplayDateTime(row.updatedAt)}
                  </td>
                </tr>
              ))}
              {report.bpjsDetails.length === 0 ? (
                <tr>
                  <td
                    colSpan={13}
                    className="px-4 py-5 text-center text-slate-500"
                  >
                    Belum ada anggota keluarga aktif.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
