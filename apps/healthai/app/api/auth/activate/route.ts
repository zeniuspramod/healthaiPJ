import { NextRequest, NextResponse } from "next/server";
import {
  VerificationTokenService,
  SuperAdminService,
  AuthIdentityService,
  TenantService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { ServiceURLs } from "@healthai/config";
import { ActivateAccountSchema } from "@/lib/validation";
import bcrypt from "bcryptjs";
import crypto from "crypto";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// ActivateAccountSchema is imported from centralized validation
// Defined in: lib/validation/activation-schemas.ts
// Schema validates: token, email, password, tenantId (optional)

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Optional)
// ============================================================================

// No additional types needed for this route

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/activate
 *
 * Description: Activate user account with token and set initial password
 *
 * Authentication: Not Required (public activation endpoint)
 * Authorization: Public (requires valid activation token)
 *
 * Request:
 * - Body: { token: string, email: string, password: string, tenantId?: string }
 *
 * Response:
 * - 200: Activation successful with redirect URL
 *   - { success: true, redirectUrl: string }
 * - 400: Validation error or invalid/expired token
 *   - { success: false, error: string }
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (RateLimitPresets.auth)
 *
 * Business Logic:
 * 1. Validate request body (token, email, password, optional tenantId)
 * 2. Verify activation token is valid and not expired
 * 3. Hash the new password
 * 4. Activate user in target database (tenant or super admin)
 * 5. Update AuthIdentity with password and verification status
 * 6. Mark activation token as used
 * 7. Return appropriate redirect URL based on user type
 */
async function activateHandler(...args: unknown[]): Promise<Response> {
  const req = args[0] as NextRequest;
  try {
    // ═══════════════════════════════════════════════════════════
    // 1. VALIDATE REQUEST BODY
    // ═══════════════════════════════════════════════════════════
    const body = await req.json();
    const validation = ActivateAccountSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: validation.error.errors[0].message,
        },
        { status: 400 },
      );
    }

    const { token, email, password, tenantId } = validation.data;

    // ═══════════════════════════════════════════════════════════
    // 2. VERIFY ACTIVATION TOKEN
    // ═══════════════════════════════════════════════════════════
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const verificationRecord = await VerificationTokenService.findValidToken(
      tokenHash,
      email,
    );

    if (!verificationRecord) {
      return NextResponse.json(
        { success: false, error: "Invalid or expired activation token" },
        { status: 400 },
      );
    }

    // ═══════════════════════════════════════════════════════════
    // 3. HASH NEW PASSWORD
    // ═══════════════════════════════════════════════════════════
    const hashedPassword = await bcrypt.hash(password, 12);

    // ═══════════════════════════════════════════════════════════
    // 4. UPDATE CENTRALIZED AUTH IDENTITY
    // ═══════════════════════════════════════════════════════════
    await AuthIdentityService.updateIdentity(email, {
      passwordHash: hashedPassword,
      isEmailVerified: true,
      isActive: true,
    });

    // ═══════════════════════════════════════════════════════════
    // 5. ACTIVATE USER IN TARGET DATABASE
    // ═══════════════════════════════════════════════════════════
    if (verificationRecord.tenantId) {
      // Tenant administrator activation - just mark as active in tenant DB
      // The user already exists from the provisioning step
      // We just need to mark them as active
      // Note: This is handled by the tenant-specific service
      // For now, we rely on AuthIdentity being the source of truth
    } else {
      // Super admin activation (no tenantId)
      await SuperAdminService.activateSuperAdmin(email);
    }

    // ═══════════════════════════════════════════════════════════
    // 6. MARK TOKEN AS USED
    // ═══════════════════════════════════════════════════════════
    await VerificationTokenService.markAsUsed(verificationRecord.id);

    // ═══════════════════════════════════════════════════════════
    // 7. DETERMINE REDIRECT URL
    // ═══════════════════════════════════════════════════════════
    let redirectUrl = "/";

    if (verificationRecord.tenantId) {
      // Tenant-specific redirect
      const tenant = await TenantService.getTenant(verificationRecord.tenantId);

      if (tenant) {
        // Priority:
        // 1. Tenant-specific URL (custom domain)
        // 2. Environment variable for portal type (diagnostic, dental, etc.)
        // 3. Default tenant portal (fallback)
        if (tenant.tenantPortalUrl) {
          redirectUrl = tenant.tenantPortalUrl;
        } else if (tenant.type === "diagnostic_center") {
          redirectUrl = ServiceURLs.diagnostic.public;
        } else if (tenant.type === "clinic") {
          // Check if it's a dental clinic
          const specialties = tenant.specialties || [];
          const isDental = specialties.some(
            (ts: any) => ts.specialty?.name === "Dental",
          );

          if (isDental) {
            redirectUrl = ServiceURLs.dental.public;
          } else {
            redirectUrl = ServiceURLs.tenant.public;
          }
        } else {
          redirectUrl = ServiceURLs.tenant.public;
        }
      }
    } else {
      // Super admin redirect
      redirectUrl = ServiceURLs.superAdmin.public;
    }

    // ═══════════════════════════════════════════════════════════
    // 8. RETURN SUCCESS RESPONSE
    // ═══════════════════════════════════════════════════════════
    // Account activated successfully

    return NextResponse.json({
      success: true,
      redirectUrl,
    });
  } catch (error: any) {
    // Log error for debugging (consider using a proper logger in production)
    // console.error('[Auth Gateway] Activation error:', error)

    return NextResponse.json(
      {
        success: false,
        error: error.message || "Activation failed",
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
export const POST = withRateLimit(activateHandler, RateLimitPresets.auth);
