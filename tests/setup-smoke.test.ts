import { describe, expect, it } from "vitest";
import { errorResponse, successResponse } from "@/lib/api-response";

describe("api-response helpers", () => {
  it("formats success response consistently", () => {
    const res = successResponse({ status: "ok" });
    expect(res).toEqual({
      success: true,
      data: { status: "ok" },
    });
  });

  it("formats error response without internal details", () => {
    const res = errorResponse("VALIDATION_ERROR", "Input tidak valid", {
      nip: ["NIP wajib diisi"],
    });
    expect(res).toEqual({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Input tidak valid",
        details: { nip: ["NIP wajib diisi"] },
      },
    });
  });
});
