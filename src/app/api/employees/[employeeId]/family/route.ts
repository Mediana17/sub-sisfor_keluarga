import { NextResponse } from "next/server";
import {
  errorResponse,
  formatZodFieldErrors,
  successResponse,
} from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import {
  getEmployeeFamilyOverview,
  recordFamilyChange,
} from "@/services/family.service";
import {
  employeeIdSchema,
  familyChangeSchema,
} from "@/validators/family.validator";

interface RouteContext {
  params: Promise<{ employeeId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { employeeId: rawEmployeeId } = await context.params;
    const parsedId = employeeIdSchema.safeParse(rawEmployeeId);
    if (!parsedId.success) {
      return NextResponse.json(
        errorResponse("VALIDATION_ERROR", "ID pegawai tidak valid."),
        { status: 400 }
      );
    }

    const result = await getEmployeeFamilyOverview(parsedId.data);
    if (!result.ok) {
      return NextResponse.json(
        errorResponse(result.code, result.message),
        { status: result.status }
      );
    }

    return NextResponse.json(successResponse(result.overview), { status: 200 });
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat mengambil data keluarga."
      ),
      { status: 500 }
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const { employeeId: rawEmployeeId } = await context.params;
    const parsedId = employeeIdSchema.safeParse(rawEmployeeId);
    if (!parsedId.success) {
      return NextResponse.json(
        errorResponse("VALIDATION_ERROR", "ID pegawai tidak valid."),
        { status: 400 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        errorResponse("INVALID_JSON", "Format request JSON tidak valid."),
        { status: 400 }
      );
    }

    const parsedBody = familyChangeSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      const firstMessage =
        parsedBody.error.issues[0]?.message ??
        "Data perubahan keluarga tidak valid.";
      return NextResponse.json(
        errorResponse(
          "VALIDATION_ERROR",
          firstMessage,
          formatZodFieldErrors(parsedBody.error)
        ),
        { status: 400 }
      );
    }

    const result = await recordFamilyChange(
      parsedId.data,
      parsedBody.data,
      auth.session.username
    );

    if (!result.ok) {
      return NextResponse.json(
        errorResponse(result.code, result.message),
        { status: result.status }
      );
    }

    return NextResponse.json(
      successResponse({
        member: result.member,
        log: result.log,
        overview: result.overview,
      }),
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat menyimpan perubahan keluarga."
      ),
      { status: 500 }
    );
  }
}
