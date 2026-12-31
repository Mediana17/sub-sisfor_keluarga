import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import { listEmployeesForQuickSelect } from "@/services/employee.service";

export async function GET() {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const employees = await listEmployeesForQuickSelect();
    return NextResponse.json(successResponse({ employees }), { status: 200 });
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat memuat daftar pegawai."
      ),
      { status: 500 }
    );
  }
}
