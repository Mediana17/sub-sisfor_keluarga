import { DashboardShell } from "@/components/dashboard-shell";
import { EmployeeLookup } from "@/components/features/employee-lookup";
import { requireDashboardSession } from "@/lib/require-dashboard-session";

export default async function FamilyPage() {
  const session = await requireDashboardSession();

  return (
    <DashboardShell
      session={session}
      activePath="/family"
      title="Input Data Keluarga"
    >
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
          Pencatatan Data
        </p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">
          Data Keluarga Pegawai
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Pilih pegawai berdasarkan NIP untuk melihat data Personalia dan
          mencatat anggota keluarga atau perubahan statusnya.
        </p>
      </section>

      <EmployeeLookup />
    </DashboardShell>
  );
}
