/**
 * API Route: Newsletter Subscription
 *
 * MANDATORY: Follows @healthai API route template
 */

import { NextRequest, NextResponse } from "next/server";
import {
  withRateLimit,
  RateLimitPresets,
  PlatformIntegrationService,
} from "@healthai/services";
import { z } from "zod";
import {
  sanitizeNewsletterFormData,
  containsXssPatterns,
  containsSqlInjectionPatterns,
} from "@/lib/security";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 */
const newsletterSchema = z.object({
  email: z.string().email("Invalid email address"),
  name: z.string().optional(),
});

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/newsletter/subscribe
 *
 * Description: Subscribe email to newsletter
 *
 * Authentication: Not Required (public endpoint)
 * Authorization: Public access
 *
 * Request:
 * - Body: { email: string, name?: string }
 *
 * Response:
 * - 200: { success: true }
 * - 400: Validation error
 * - 500: Server error
 *
 * Rate Limit: 5 requests per 15 minutes per IP (auth preset)
 */
async function newsletterSubscribeHandler(
  ...args: unknown[]
): Promise<Response> {
  const request = args[0] as NextRequest;
  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract and validate request body
    const body = await request.json();
    const validation = newsletterSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const validatedData = validation.data;

    // Sanitize all input data to prevent XSS and SQL injection
    const sanitizedData = sanitizeNewsletterFormData({
      email: validatedData.email,
      name: validatedData.name,
    });

    // Additional security check: detect malicious patterns
    const fieldsToCheck = [sanitizedData.email, sanitizedData.name || ""];

    for (const field of fieldsToCheck) {
      if (containsXssPatterns(field) || containsSqlInjectionPatterns(field)) {
        // eslint-disable-next-line no-console
        console.warn(
          "[API] Suspicious input detected in newsletter subscription:",
          field.substring(0, 50),
        );
        return NextResponse.json(
          { error: "Invalid input detected. Please check your submission." },
          { status: 400 },
        );
      }
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    // TODO: Implement actual newsletter subscription logic
    // 1. Add email to email marketing platform
    // 2. Create subscription record in database

    // For now, just log
    // eslint-disable-next-line no-console
    console.log("[API] Newsletter subscription:", sanitizedData);

    // Send confirmation email using PlatformIntegrationService
    try {
      await PlatformIntegrationService.sendEmail({
        to: sanitizedData.email,
        subject: "Welcome to HealthAI Newsletter",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1E3A5F;">Welcome to HealthAI Newsletter!</h2>
            ${sanitizedData.name ? `<p>Hi ${sanitizedData.name},</p>` : "<p>Hi there,</p>"}
            <p>Thank you for subscribing to our newsletter. You'll now receive updates about:</p>
            <ul>
              <li>Latest healthcare technology trends</li>
              <li>Platform updates and new features</li>
              <li>Industry insights and best practices</li>
              <li>Exclusive offers and announcements</li>
            </ul>
            <p>We're excited to have you as part of our community!</p>
            <p style="color: #666; font-size: 12px; margin-top: 30px;">
              You can unsubscribe at any time by clicking the unsubscribe link in our emails.
            </p>
            <p style="color: #666; font-size: 12px;">
              HealthAI Platform - Transforming Healthcare with AI
            </p>
          </div>
        `,
        text: `Welcome to HealthAI Newsletter!\n\n${sanitizedData.name ? `Hi ${sanitizedData.name},\n\n` : "Hi there,\n\n"}Thank you for subscribing to our newsletter. You'll now receive updates about:\n\n- Latest healthcare technology trends\n- Platform updates and new features\n- Industry insights and best practices\n- Exclusive offers and announcements\n\nWe're excited to have you as part of our community!\n\nYou can unsubscribe at any time by clicking the unsubscribe link in our emails.\n\nHealthAI Platform - Transforming Healthcare with AI`,
      });
    } catch (emailError) {
      console.error("[API] Failed to send confirmation email:", emailError);
      // Don't fail the request if email fails
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/newsletter/subscribe:", error);

    // Handle specific error types
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 },
      );
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Unknown error
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Using auth preset: 5 requests per 15 minutes (strict for public forms)
 */
export const POST = withRateLimit(
  newsletterSubscribeHandler,
  RateLimitPresets.auth,
);
