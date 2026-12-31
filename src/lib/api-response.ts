import type { ZodError } from "zod";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

export function successResponse<T>(data: T): ApiSuccessResponse<T> {
  return {
    success: true,
    data,
  };
}

/**
 * Formats an API error payload without exposing internal stack traces.
 */
export function errorResponse(
  code: string,
  message: string,
  details?: Record<string, string[]>
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  };
}

/**
 * Normalizes Zod field errors into a clean `Record<string, string[]>` map.
 */
export function formatZodFieldErrors(
  error: ZodError
): Record<string, string[]> {
  const flattened = error.flatten().fieldErrors;
  const result: Record<string, string[]> = {};

  for (const [field, messages] of Object.entries(flattened)) {
    if (messages && messages.length > 0) {
      result[field] = messages;
    }
  }

  return result;
}
