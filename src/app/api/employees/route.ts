import { NextResponse } from "next/server";
import {
  errorResponse,
  formatZodFieldErrors,
  successResponse,
} from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import {
  listEmployeesForQuickSelect,
  lookupEmployeeByNip,
} from "@/services/employee.service";
import { nipSearchSchema } from "@/validators/employee.validator";

export async function GET(request: Request) {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { searchParams } = new URL(request.url);
    if (!searchParams.has("nip")) {
      const employees = await listEmployeesForQuickSelect();
      return NextResponse.json(
        successResponse({ employees }),
        { status: 200 }
      );
    }

    const rawNip = searchParams.get("nip") ?? "";

    const parsed = nipSearchSchema.safeParse({ nip: rawNip });
    if (!parsed.success) {
      const firstMessage =
        parsed.error.issues[0]?.message ?? "NIP tidak valid.";
      return NextResponse.json(
        errorResponse(
          "VALIDATION_ERROR",
          firstMessage,
          formatZodFieldErrors(parsed.error)
        ),
        { status: 400 }
      );
    }

    const result = await lookupEmployeeByNip(parsed.data.nip);
    if (!result.ok) {
      return NextResponse.json(
        errorResponse(result.code, result.message),
        { status: result.status }
      );
    }

    return NextResponse.json(
      successResponse({ employee: result.employee }),
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat mengambil data pegawai."
      ),
      { status: 500 }
    );
  }
}
