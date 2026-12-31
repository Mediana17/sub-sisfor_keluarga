import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sistem Informasi Keluarga Pegawai",
  description:
    "Sub-Sistem Informasi Keluarga Pegawai (Sub-Sisfor Keluarga) — Pengelolaan data keluarga pegawai untuk sinkronisasi BPJS dan Penggajian.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
