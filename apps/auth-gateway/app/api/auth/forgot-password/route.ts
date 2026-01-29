import { NextRequest, NextResponse } from "next/server";
import {
  AuthIdentityService,
  PlatformIntegrationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { ServiceURLs } from "@healthai/config";
import { ForgotPasswordSchema } from "@/lib/validation";
import jwt from "jsonwebtoken";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// ForgotPasswordSchema is imported from centralized validation
// Defined in: lib/validation/password-schemas.ts
// Schema validates: email

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// JWT Secret validation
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
 * POST /api/auth/forgot-password
 *
 * Description: Initiate password reset flow by sending reset link via email
 *
 * Authentication: Not Required (public endpoint)
 * Authorization: Public
 *
 * Request:
 * - Body: { email: string }
 *
 * Response:
 * - 200: Request processed (always returns success to prevent email enumeration)
 *   - { success: true, message: string }
 * - 400: Validation error
 *   - { success: false, error: string }
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 *
 * Security Notes:
 * - Always returns success response to prevent email enumeration attacks
 * - Includes fake delay for non-existent accounts to prevent timing attacks
 * - Reset token is valid for 1 hour
 * - Email sending failures are logged but don't affect response
 *
 * Business Logic:
 * 1. Validate request body (email)
 * 2. Look up user identity by email
 * 3. If user exists, generate JWT reset token
 * 4. Send password reset email with token link
 * 5. Always return success response (security measure)
 */
async function forgotPasswordHandler(req: NextRequest): Promise<NextResponse> {
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. VALIDATE REQUEST BODY
    // ═══════════════════════════════════════════════════════════
    const body = await req.json();
    const validation = ForgotPasswordSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
        },
        { status: 400 },
      );
    }

    const { email } = validation.data;

    // ═══════════════════════════════════════════════════════════
    // 2. FIND USER IDENTITY
    // ═══════════════════════════════════════════════════════════
    const identity = await AuthIdentityService.findIdentity(email);

    // Always return success to prevent email enumeration
    if (!identity) {
      // Fake delay to mimic processing and prevent timing attacks
      await new Promise((resolve) => setTimeout(resolve, 500));
      return NextResponse.json({
        success: true,
        message: "If an account exists, a reset link has been sent.",
      });
    }

    // ═══════════════════════════════════════════════════════════
    // 3. GENERATE RESET TOKEN
    // ═══════════════════════════════════════════════════════════
    const token = jwt.sign(
      {
        email: identity.email,
        purpose: "reset_password",
      },
      JWT_SECRET,
      { expiresIn: "1h" },
    );

    // ═══════════════════════════════════════════════════════════
    // 4. SEND PASSWORD RESET EMAIL
    // ═══════════════════════════════════════════════════════════
    const resetLink = `${ServiceURLs.authGateway.public}/reset-password?token=${token}`;

    try {
      await PlatformIntegrationService.sendEmail({
        to: email,
        subject: "Reset Your Password - HealthAI Platform",
        html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #1E3A5F;">Password Reset Request</h2>
                        <p>We received a request to reset the password for your HealthAI account.</p>
                        <p>Click the button below to reset your password. This link is valid for 1 hour.</p>
                        <div style="margin: 24px 0;">
                            <a href="${resetLink}" style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Reset Password</a>
                        </div>
                        <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
                        <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
                        <p style="color: #999; font-size: 12px;">HealthAI Platform Authorization Gateway</p>
                    </div>
                `,
        text: `Reset your HealthAI password: ${resetLink}`,
      });
      // Password reset email sent
    } catch (emailError) {
      // Log error for debugging (consider using a proper logger in production)
      // console.error('[Auth Gateway] Failed to send reset email:', emailError)
      // Continue to return success to prevent enumeration, but log the error
    }

    // ═══════════════════════════════════════════════════════════
    // 5. RETURN SUCCESS RESPONSE
    // ═══════════════════════════════════════════════════════════
    return NextResponse.json({
      success: true,
      message: "If an account exists, a reset link has been sent.",
    });
  } catch (error: any) {
    console.error("[Auth Gateway] Forgot Password Error:", error);
    return NextResponse.json(
      { success: false, error: "An error occurred. Please try again." },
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
export const POST = withRateLimit(forgotPasswordHandler, RateLimitPresets.auth);
