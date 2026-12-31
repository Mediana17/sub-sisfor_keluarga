import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { requireDashboardSession } from "@/lib/require-dashboard-session";

const QUICK_LINKS = [
  {
    href: "/family",
    eyebrow: "Pencatatan",
    title: "Input Data Keluarga",
    description:
      "Cari pegawai, lalu catat pasangan, anak, atau perubahan status keluarga.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="8" r="3.25" />
        <path d="M3.5 19v-1.25a5.5 5.5 0 0 1 11 0V19M17 8v6m-3-3h6" />
      </svg>
    ),
  },
  {
    href: "/exports",
    eyebrow: "Laporan",
    title: "Ekspor & Rekap",
    description:
      "Lihat rekap keluarga dan unduh file CSV untuk BPJS serta Penggajian.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M12 3.5v11m0 0 4-4m-4 4-4-4M4 17.5v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
      </svg>
    ),
  },
];

export default async function HomePage() {
  const session = await requireDashboardSession();

  return (
    <DashboardShell
      session={session}
      activePath="/"
      title="Dashboard Data Keluarga Pegawai"
    >
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0b3028] via-[#105447] to-[#087f72] p-5 text-white shadow-xl shadow-emerald-950/10 sm:p-7">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
          <span className="size-1.5 rounded-full bg-emerald-300 shadow-[0_0_10px_rgba(110,231,183,0.8)]" />
          Sesi aktif · akses terverifikasi
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
          Selamat Datang, {session.fullName}
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-teal-50/75">
          Anda masuk sebagai petugas{" "}
          <span className="font-medium text-white">{session.role}</span>. Pilih
          menu untuk mencari data pegawai, mencatat perubahan keluarga, atau
          menyiapkan rekapitulasi bulanan.
        </p>
      </section>

      <section className="mt-7" aria-labelledby="quick-links-heading">
        <div className="mb-4">
          <h2
            id="quick-links-heading"
            className="text-lg font-bold text-slate-900"
          >
            Akses Cepat
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Buka halaman sesuai pekerjaan yang ingin dilakukan.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/5 transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-teal-50 text-teal-800 transition group-hover:bg-teal-100 [&>svg]:size-5">
                {item.icon}
              </span>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
                {item.eyebrow}
              </p>
              <div className="mt-1 flex items-center justify-between gap-3">
                <h3 className="text-base font-bold text-slate-900">
                  {item.title}
                </h3>
                <span
                  aria-hidden="true"
                  className="text-lg text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-700"
                >
                  →
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </Link>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
