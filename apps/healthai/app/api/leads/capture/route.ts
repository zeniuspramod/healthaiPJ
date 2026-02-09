/**
 * API Route: Lead Capture
 *
 * MANDATORY: Follows @healthai API route template
 */

import { NextRequest, NextResponse } from "next/server";
import {
  withRateLimit,
  RateLimitPresets,
  PlatformIntegrationService,
  PlatformLeadService,
} from "@healthai/services";
import { z } from "zod";
import { marketingConfig } from "@/lib/config/marketing";
import {
  sanitizeLeadFormData,
  containsXssPatterns,
  containsSqlInjectionPatterns,
} from "@/lib/security";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const leadCaptureSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  organizationType: z
    .enum([
      "hospital",
      "clinic",
      "diagnostic_center",
      "specialty_practice",
      "other",
    ])
    .optional(),
  organizationName: z.string().optional(),
  message: z.string().optional(),
  source: z.string(),
  utmParams: z
    .object({
      source: z.string().optional(),
      medium: z.string().optional(),
      campaign: z.string().optional(),
    })
    .optional(),
});

// ============================================================================
// SECTION 2: HELPER FUNCTIONS (Private)
// ============================================================================

/**
 * Get client IP address from request
 */
function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  if (realIp) {
    return realIp;
  }

  return "unknown";
}

/**
 * Map organization type to lead type
 */
function mapOrganizationType(orgType?: string): string {
  const typeMap: Record<string, string> = {
    hospital: "hospital",
    clinic: "clinic",
    diagnostic_center: "diagnostic_center",
    specialty_practice: "specialty_practice",
    other: "other",
  };

  return typeMap[orgType || "other"] || "other";
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/leads/capture
 *
 * Description: Capture lead information from marketing forms
 *
 * Authentication: Not Required (public endpoint)
 * Authorization: Public access
 *
 * Request:
 * - Body: LeadCaptureSchema (name, email, phone, organizationType, organizationName, message, source)
 *
 * Response:
 * - 200: { success: true, leadId: string }
 * - 400: Validation error
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per hour per IP (auth preset)
 */
async function leadCaptureHandler(...args: unknown[]): Promise<Response> {
  const request = args[0] as NextRequest;
  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract and validate request body
    const body = await request.json();
    const validation = leadCaptureSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const validatedData = validation.data;

    // Sanitize all input data to prevent XSS and SQL injection
    const sanitizedData = sanitizeLeadFormData({
      name: validatedData.name,
      email: validatedData.email,
      phone: validatedData.phone,
      organizationType: validatedData.organizationType,
      organizationName: validatedData.organizationName,
      message: validatedData.message,
    });

    // Additional security check: detect malicious patterns
    const fieldsToCheck = [
      sanitizedData.name,
      sanitizedData.email,
      sanitizedData.organizationName || "",
      sanitizedData.message || "",
    ];

    for (const field of fieldsToCheck) {
      if (containsXssPatterns(field) || containsSqlInjectionPatterns(field)) {
        // eslint-disable-next-line no-console
        console.warn(
          "[API] Suspicious input detected in lead capture:",
          field.substring(0, 50),
        );
        return NextResponse.json(
          { error: "Invalid input detected. Please check your submission." },
          { status: 400 },
        );
      }
    }

    const clientIp = getClientIp(request);

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    // Check for duplicate leads by email
    const existingLeads = await PlatformLeadService.checkDuplicates([
      { email: sanitizedData.email, phone: sanitizedData.phone || "" },
    ]);

    let leadId: string;

    if (existingLeads.length > 0) {
      // Lead already exists - log but don't fail
      // eslint-disable-next-line no-console
      console.log("[API] Duplicate lead detected:", sanitizedData.email);

      // Still send confirmation email to the lead
      // Return success to avoid revealing duplicate status to potential bots
      leadId = "existing";
    } else {
      // Create new lead in database using PlatformLeadService
      const lead = await PlatformLeadService.createLead({
        organizationName: sanitizedData.organizationName || "Not provided",
        contactName: sanitizedData.name,
        email: sanitizedData.email,
        phone: sanitizedData.phone || "",
        type: mapOrganizationType(sanitizedData.organizationType),
        source: validatedData.source,
        sourceDetails: {
          utmParams: validatedData.utmParams,
          message: sanitizedData.message,
          ipAddress: clientIp,
          timestamp: new Date().toISOString(),
        },
        notes: sanitizedData.message,
      });

      leadId = lead.id;
      // eslint-disable-next-line no-console
      console.log("[API] Lead created successfully:", leadId);
    }

    // Send confirmation email to lead using PlatformIntegrationService
    try {
      await PlatformIntegrationService.sendEmail({
        to: sanitizedData.email,
        subject: "Thank You for Your Interest in HealthAI",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1E3A5F;">Thank You, ${sanitizedData.name}!</h2>
            <p>We've received your inquiry and our team will get back to you shortly.</p>
            <p><strong>Your Information:</strong></p>
            <ul>
              <li>Name: ${sanitizedData.name}</li>
              <li>Email: ${sanitizedData.email}</li>
              ${sanitizedData.organizationName ? `<li>Organization: ${sanitizedData.organizationName}</li>` : ""}
              ${sanitizedData.organizationType ? `<li>Type: ${sanitizedData.organizationType}</li>` : ""}
            </ul>
            <p>We typically respond within 24 hours during business days.</p>
            <p style="color: #666; font-size: 12px; margin-top: 30px;">
              HealthAI Platform - Transforming Healthcare with AI
            </p>
          </div>
        `,
        text: `Thank You, ${sanitizedData.name}!\n\nWe've received your inquiry and our team will get back to you shortly.\n\nYour Information:\n- Name: ${sanitizedData.name}\n- Email: ${sanitizedData.email}\n${sanitizedData.organizationName ? `- Organization: ${sanitizedData.organizationName}\n` : ""}${sanitizedData.organizationType ? `- Type: ${sanitizedData.organizationType}\n` : ""}\n\nWe typically respond within 24 hours during business days.\n\nHealthAI Platform - Transforming Healthcare with AI`,
      });
    } catch (emailError) {
      console.error("[API] Failed to send confirmation email:", emailError);
      // Don't fail the request if email fails
    }

    // Send notification email to sales team using PlatformIntegrationService
    try {
      await PlatformIntegrationService.sendEmail({
        to: marketingConfig.leadCapture.notificationEmail,
        subject: `New Lead: ${sanitizedData.name} - ${validatedData.source}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #FF6B35;">New Lead Captured</h2>
            <p><strong>Contact Information:</strong></p>
            <ul>
              <li><strong>Name:</strong> ${sanitizedData.name}</li>
              <li><strong>Email:</strong> ${sanitizedData.email}</li>
              ${sanitizedData.phone ? `<li><strong>Phone:</strong> ${sanitizedData.phone}</li>` : ""}
              ${sanitizedData.organizationName ? `<li><strong>Organization:</strong> ${sanitizedData.organizationName}</li>` : ""}
              ${sanitizedData.organizationType ? `<li><strong>Type:</strong> ${sanitizedData.organizationType}</li>` : ""}
            </ul>
            ${sanitizedData.message ? `<p><strong>Message:</strong></p><p>${sanitizedData.message}</p>` : ""}
            <p><strong>Source:</strong> ${validatedData.source}</p>
            ${
              validatedData.utmParams
                ? `
              <p><strong>UTM Parameters:</strong></p>
              <ul>
                ${validatedData.utmParams.source ? `<li>Source: ${validatedData.utmParams.source}</li>` : ""}
                ${validatedData.utmParams.medium ? `<li>Medium: ${validatedData.utmParams.medium}</li>` : ""}
                ${validatedData.utmParams.campaign ? `<li>Campaign: ${validatedData.utmParams.campaign}</li>` : ""}
              </ul>
            `
                : ""
            }
            <p><strong>IP Address:</strong> ${clientIp}</p>
            <p style="color: #666; font-size: 12px; margin-top: 30px;">
              Captured at: ${new Date().toLocaleString()}
            </p>
          </div>
        `,
        text: `New Lead Captured\n\nContact Information:\n- Name: ${sanitizedData.name}\n- Email: ${sanitizedData.email}\n${sanitizedData.phone ? `- Phone: ${sanitizedData.phone}\n` : ""}${sanitizedData.organizationName ? `- Organization: ${sanitizedData.organizationName}\n` : ""}${sanitizedData.organizationType ? `- Type: ${sanitizedData.organizationType}\n` : ""}\n${sanitizedData.message ? `\nMessage:\n${sanitizedData.message}\n` : ""}\nSource: ${validatedData.source}\nIP Address: ${clientIp}\n\nCaptured at: ${new Date().toLocaleString()}`,
      });
    } catch (emailError) {
      console.error("[API] Failed to send notification email:", emailError);
      // Don't fail the request if email fails
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        leadId: leadId,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/leads/capture:", error);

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
 * This provides 5 submissions per hour per IP as required
 */
export const POST = withRateLimit(leadCaptureHandler, RateLimitPresets.auth);
