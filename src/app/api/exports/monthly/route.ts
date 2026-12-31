import { NextResponse } from "next/server";
import { errorResponse } from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import {
  createBpjsFamilyExport,
  createMonthlyFamilyExport,
  MissingBpjsNikError,
} from "@/services/export.service";

export async function GET(request: Request) {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    const exportType = searchParams.get("type");

    const artifact =
      exportType === "bpjs"
        ? await createBpjsFamilyExport()
        : await createMonthlyFamilyExport();

    return new NextResponse(artifact.csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${artifact.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof MissingBpjsNikError) {
      return NextResponse.json(
        errorResponse("MISSING_NIK", error.message),
        { status: 422 }
      );
    }

    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat membuat file ekspor bulanan."
      ),
      { status: 500 }
    );
  }
}
