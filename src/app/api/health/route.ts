import { NextResponse } from "next/server";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function GET() {
  try {
    return NextResponse.json(
      successResponse({
        service: "sisfor-keluarga",
        status: "ok",
      }),
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      errorResponse("INTERNAL_ERROR", "Terjadi kesalahan pada server."),
      { status: 500 }
    );
  }
}
