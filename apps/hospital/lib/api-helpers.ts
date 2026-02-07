/**
 * Shared API Route Helpers
 * Location: apps/hospital/lib/api-helpers.ts
 *
 * Reusable response builders, auth verification, and error handling
 * for all hospital API routes. Eliminates duplication across route files.
 *
 * @module ApiHelpers
 */

import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getServerSession } from "@/lib/auth";

// =============================================================================
// TYPES
// =============================================================================

/** Authenticated session returned by verifyAuth */
export interface AuthSession {
  userId: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  tenantName: string;
  portal: "hospital";
}

/** Result of verifyAuth — either a session or an error response */
type AuthResult =
  | { session: AuthSession; error?: undefined }
  | { session?: undefined; error: NextResponse };

/** Type guard for domain errors with toResponse() and statusCode */
interface DomainError {
  toResponse: () => { success: false; error: Record<string, unknown> };
  statusCode: number;
}

// =============================================================================
// RESPONSE HELPERS
// =============================================================================

/**
 * Creates a standardized success JSON response
 *
 * @param data - Response payload
 * @param status - HTTP status code (default: 200)
 * @returns NextResponse with success envelope
 *
 * @example
 * ```typescript
 * return successResponse(patientList)
 * return successResponse(createdPatient, 201)
 * ```
 */
export function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status });
}

/**
 * Creates a standardized error JSON response
 *
 * @param code - Machine-readable error code
 * @param message - Human-readable error message
 * @param status - HTTP status code
 * @param details - Optional additional error context
 * @returns NextResponse with error envelope
 *
 * @example
 * ```typescript
 * return errorResponse('UNAUTHORIZED', 'Authentication required', 401)
 * ```
 */
export function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, ...details, timestamp: new Date().toISOString() },
    },
    { status },
  );
}

// =============================================================================
// AUTH VERIFICATION
// =============================================================================

/**
 * Verifies the request is authenticated and from the hospital portal
 *
 * @returns Session object or error response
 *
 * @example
 * ```typescript
 * const auth = await verifyAuth()
 * if (auth.error) return auth.error
 * const { tenantId } = auth.session
 * ```
 */
export async function verifyAuth(): Promise<AuthResult> {
  const session = await getServerSession();
  if (!session) {
    return {
      error: errorResponse("UNAUTHORIZED", "Authentication required", 401),
    };
  }
  if (session.portal !== "hospital") {
    return {
      error: errorResponse("FORBIDDEN", "Hospital portal access required", 403),
    };
  }
  return { session };
}

// =============================================================================
// ERROR HANDLER
// =============================================================================

/**
 * Handles errors from service/validation layers and returns appropriate responses.
 * Supports domain errors (with toResponse/statusCode), Zod validation errors,
 * and unknown errors.
 *
 * @param error - Unknown error from try/catch
 * @param isDomainError - Type guard function for the domain's error class
 * @param logPrefix - Prefix for console.error logging (e.g., 'Patient API')
 * @returns Standardized error NextResponse
 *
 * @example
 * ```typescript
 * catch (error) {
 *   return handleApiError(error, isPatientError, 'Patient API')
 * }
 * ```
 */
export function handleApiError(
  error: unknown,
  isDomainError: (err: unknown) => err is DomainError,
  logPrefix: string,
): NextResponse {
  if (isDomainError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode });
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: error.errors,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 400 },
    );
  }

  console.error(`${logPrefix} Error:`, error);
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred",
        timestamp: new Date().toISOString(),
      },
    },
    { status: 500 },
  );
}
