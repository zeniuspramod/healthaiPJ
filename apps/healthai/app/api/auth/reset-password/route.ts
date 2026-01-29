import { NextRequest, NextResponse } from "next/server";
import {
  AuthIdentityService,
  VerificationTokenService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { ResetPasswordSchema } from "@/lib/validation";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcryptjs";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// ResetPasswordSchema is imported from centralized validation
// Defined in: lib/validation/password-schemas.ts
// Schema validates: token, password

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// JWT_SECRET is required for password reset token verification
const JWT_SECRET = process.env.JWT_SECRET as string;
if (!JWT_SECRET) {
  throw new Error(
    "❌ JWT_SECRET environment variable is required for password reset functionality.\n" +
      "Add it to your .env file with a secure random value.\n" +
      "Example: JWT_SECRET=your-secure-random-secret-here",
  );
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/reset-password
 *
 * Description: Reset user password using a valid reset token (JWT or opaque token)
 *
 * Authentication: Not Required (public password reset endpoint)
 * Authorization: Public (requires valid reset token)
 *
 * Request:
 * - Body: { token: string, password: string }
 *
 * Response:
 * - 200: Password reset successful
 *   - { success: true, message: string }
 * - 400: Validation error or invalid/expired token
 *   - { success: false, error: string }
 * - 404: User not found
 *   - { success: false, error: string }
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 *
 * Business Logic:
 * 1. Validate request body (token, password)
 * 2. Verify reset token (supports both JWT and opaque tokens)
 *    - JWT tokens: Verify signature and extract email
 *    - Opaque tokens: Hash and lookup in verification_tokens table
 * 3. Verify user identity exists
 * 4. Hash the new password
 * 5. Update user password and reset failed login attempts
 * 6. Invalidate the reset token (for opaque tokens)
 * 7. Return success response
 */
async function resetPasswordHandler(req: NextRequest): Promise<NextResponse> {
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. VALIDATE REQUEST BODY
    // ═══════════════════════════════════════════════════════════
    const body = await req.json();
    const validation = ResetPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
        },
        { status: 400 },
      );
    }

    const { token, password } = validation.data;

    // ═══════════════════════════════════════════════════════════
    // 2. VERIFY RESET TOKEN (JWT or Opaque)
    // ═══════════════════════════════════════════════════════════
    let email: string | null = null;

    // 2a. Try JWT Verification
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      if (decoded.purpose === "reset_password" && decoded.email) {
        email = decoded.email;
      }
    } catch (err) {
      // Not a JWT or invalid - proceed to check Opaque Token
    }

    // 2b. If not JWT, check Opaque Token (Admin Initiated)
    if (!email) {
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

      const verificationRecord = await VerificationTokenService.findValidToken(
        tokenHash,
        undefined,
        "RESET_PASSWORD",
      );

      if (verificationRecord) {
        email = verificationRecord.identifier;
      }
    }

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired reset token" },
        { status: 400 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 3. VERIFY USER IDENTITY EXISTS
    // ═══════════════════════════════════════════════════════════
    const identity = await AuthIdentityService.findIdentity(email);
    if (!identity) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 4. HASH NEW PASSWORD
    // ═══════════════════════════════════════════════════════════
    const passwordHash = await bcrypt.hash(password, 12);

    // ═══════════════════════════════════════════════════════════
    // 5. UPDATE PASSWORD AND RESET FAILED LOGIN ATTEMPTS
    // ═══════════════════════════════════════════════════════════
    await AuthIdentityService.updateIdentity(email, {
      passwordHash,
      failedLoginAttempts: 0,
      lockedUntil: null,
    });

    // ═══════════════════════════════════════════════════════════
    // 6. INVALIDATE TOKEN (if it was opaque)
    // ═══════════════════════════════════════════════════════════
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    try {
      await VerificationTokenService.invalidateToken(
        tokenHash,
        "RESET_PASSWORD",
      );
    } catch (e) {
      // Ignore if it wasn't there (JWT case)
    }

    // ═══════════════════════════════════════════════════════════
    // 7. RETURN SUCCESS RESPONSE
    // ═══════════════════════════════════════════════════════════
    // Password reset successful

    return NextResponse.json({
      success: true,
      message: "Password successfully reset",
    });
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Auth Gateway] Reset Password Error:', error)

    return NextResponse.json(
      {
        success: false,
        error: error.message || "An error occurred during password reset",
      },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export POST handler with strict authentication rate limiting
 * Uses RateLimitPresets.auth: 5 requests per 15 minutes per IP
 */
export const POST = withRateLimit(resetPasswordHandler, RateLimitPresets.auth);
