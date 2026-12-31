"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface MonthlyExportButtonProps {
  type: "payroll" | "bpjs";
  label: string;
}

function extractFilename(
  contentDisposition: string | null,
  type: "payroll" | "bpjs"
): string {
  if (!contentDisposition) {
    return type === "bpjs"
      ? "detail-bpjs-keluarga.csv"
      : "rekap-keluarga-pegawai.csv";
  }
  const match = /filename="([^"]+)"/i.exec(contentDisposition);
  return (
    match?.[1] ??
    (type === "bpjs"
      ? "detail-bpjs-keluarga.csv"
      : "rekap-keluarga-pegawai.csv")
  );
}

export function MonthlyExportButton({
  type,
  label,
}: MonthlyExportButtonProps) {
  const router = useRouter();
  const [isExporting, setIsExporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleExport() {
    setIsExporting(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/exports/monthly?type=${type}`, {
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

      if (!response.ok) {
        let message = "Gagal mengekspor data bulanan.";
        try {
          const errPayload = (await response.json()) as {
            error?: { message?: string };
          };
          if (errPayload.error?.message) {
            message = errPayload.error.message;
          }
        } catch {
          // Keep fallback error message if response is not JSON
        }
        setErrorMessage(message);
        return;
      }

      const blob = await response.blob();
      const filename = extractFilename(
        response.headers.get("Content-Disposition"),
        type
      );

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      setStatusMessage(`File ${filename} berhasil diunduh.`);
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat mengunduh file ekspor.");
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        onClick={handleExport}
        disabled={isExporting}
        className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 focus:ring-2 focus:ring-slate-900/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isExporting ? "Menyiapkan Ekspor..." : label}
      </button>

      {statusMessage ? (
        <p role="status" className="text-xs font-medium text-emerald-700">
          {statusMessage}
        </p>
      ) : null}

      {errorMessage ? (
        <p role="alert" className="text-xs font-medium text-red-600">
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}
