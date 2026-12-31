import { DashboardShell } from "@/components/dashboard-shell";
import { FamilyReport } from "@/components/features/family-report";
import { MonthlyExportButton } from "@/components/features/monthly-export-button";
import { requireDashboardSession } from "@/lib/require-dashboard-session";

export default async function ExportsPage() {
  const session = await requireDashboardSession();

  return (
    <DashboardShell
      session={session}
      activePath="/exports"
      title="Ekspor & Laporan"
    >
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
              Rekapitulasi Bulanan
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Laporan Data Keluarga
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Lihat rekap Penggajian dan peserta aktif BPJS, atau unduh dalam
              format CSV.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <MonthlyExportButton
              type="payroll"
              label="Ekspor Penggajian"
            />
            <MonthlyExportButton
              type="bpjs"
              label="Ekspor Detail BPJS"
            />
          </div>
        </div>
      </section>

      <FamilyReport />
    </DashboardShell>
  );
}
