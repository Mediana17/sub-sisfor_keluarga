import { NextResponse } from "next/server";
import {
  errorResponse,
  formatZodFieldErrors,
  successResponse,
} from "@/lib/api-response";
import { requireOfficerSession } from "@/lib/auth-server";
import { updateFamilyMemberDetails } from "@/services/family.service";
import {
  employeeIdSchema,
  familyMemberUpdateSchema,
} from "@/validators/family.validator";

interface RouteContext {
  params: Promise<{ employeeId: string; familyMemberId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const auth = await requireOfficerSession();
    if (!auth.ok) {
      return auth.response;
    }

    const {
      employeeId: rawEmployeeId,
      familyMemberId: rawFamilyMemberId,
    } = await context.params;
    const parsedEmployeeId = employeeIdSchema.safeParse(rawEmployeeId);
    const parsedFamilyMemberId = employeeIdSchema.safeParse(rawFamilyMemberId);

    if (!parsedEmployeeId.success || !parsedFamilyMemberId.success) {
      return NextResponse.json(
        errorResponse("VALIDATION_ERROR", "ID pegawai atau anggota keluarga tidak valid."),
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

    const parsedBody = familyMemberUpdateSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      const firstMessage =
        parsedBody.error.issues[0]?.message ??
        "Data anggota keluarga tidak valid.";
      return NextResponse.json(
        errorResponse(
          "VALIDATION_ERROR",
          firstMessage,
          formatZodFieldErrors(parsedBody.error)
        ),
        { status: 400 }
      );
    }

    const result = await updateFamilyMemberDetails(
      parsedEmployeeId.data,
      parsedFamilyMemberId.data,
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
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      errorResponse(
        "INTERNAL_ERROR",
        "Terjadi kesalahan pada server saat mengoreksi data keluarga."
      ),
      { status: 500 }
    );
  }
}
