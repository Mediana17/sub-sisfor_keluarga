import Link from "next/link";
import { LogoutButton } from "@/components/features/logout-button";
import { getServerSession } from "@/lib/auth-server";

interface UnauthorizedPageProps {
  searchParams: Promise<{ reason?: string }>;
}

export default async function UnauthorizedPage({
  searchParams,
}: UnauthorizedPageProps) {
  const [{ reason }, session] = await Promise.all([
    searchParams,
    getServerSession(),
  ]);

  const isInactive = reason === "inactive";

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-12">
      <div className="rounded-xl border border-red-200 bg-white p-8 shadow-sm">
        <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
          403 — Akses Ditolak
        </span>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          {isInactive
            ? "Akun Petugas Nonaktif"
            : "Anda Tidak Memiliki Hak Akses"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {isInactive
            ? "Akun internal Anda saat ini berstatus nonaktif. Silakan hubungi administrator sistem untuk mengaktifkan akses."
            : "Sistem Informasi Keluarga Pegawai hanya dapat diakses oleh akun petugas dengan role Divisi Keluarga."}
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {session ? (
            <LogoutButton label="Keluar & Ganti Akun" />
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Kembali ke Halaman Masuk
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}
