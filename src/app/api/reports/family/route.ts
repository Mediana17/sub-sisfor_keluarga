import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import { getFamilyReportOverview } from "@/services/export.service";

export async function GET() {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const report = await getFamilyReportOverview();
    return NextResponse.json(successResponse(report), { status: 200 });
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat memuat laporan keluarga."
      ),
      { status: 500 }
    );
  }
}
