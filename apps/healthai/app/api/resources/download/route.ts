/**
 * API Route: Resource Download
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
import { marketingConfig } from "@/lib/config/marketing";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const resourceDownloadSchema = z.object({
  resourceId: z.string().min(1, "Resource ID is required"),
  resourceTitle: z.string().min(1, "Resource title is required"),
  email: z.string().email("Invalid email address"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  downloadUrl: z.string().url("Invalid download URL"),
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
 * Track download event in analytics
 */
async function trackDownloadEvent(data: {
  resourceId: string;
  resourceTitle: string;
  email: string;
  name: string;
  ipAddress: string;
}): Promise<void> {
  // Log the download event for server-side tracking
  // eslint-disable-next-line no-console
  console.log("[Analytics] Resource download tracked:", {
    event: "resource_download",
    resourceId: data.resourceId,
    resourceTitle: data.resourceTitle,
    email: data.email,
    name: data.name,
    ipAddress: data.ipAddress,
    timestamp: new Date().toISOString(),
  });

  // Note: Client-side analytics tracking is handled by the DownloadGateModal component
  // This server-side tracking is for internal logging and potential future analytics integration
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/resources/download
 *
 * Description: Handle resource download requests with email capture
 *
 * Authentication: Not Required (public endpoint)
 * Authorization: Public access
 *
 * Request:
 * - Body: ResourceDownloadSchema (resourceId, resourceTitle, email, name, downloadUrl)
 *
 * Response:
 * - 200: { success: true, downloadUrl: string }
 * - 400: Validation error
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 10 requests per hour per IP
 */
async function resourceDownloadHandler(...args: unknown[]): Promise<Response> {
  const request = args[0] as NextRequest;
  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract and validate request body
    const body = await request.json();
    const validation = resourceDownloadSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const validatedData = validation.data;
    const clientIp = getClientIp(request);

    // ------------------------------------------------------------------------
    // Step 3: Track Download Event (Analytics)
    // ------------------------------------------------------------------------

    await trackDownloadEvent({
      resourceId: validatedData.resourceId,
      resourceTitle: validatedData.resourceTitle,
      email: validatedData.email,
      name: validatedData.name,
      ipAddress: clientIp,
    });

    // ------------------------------------------------------------------------
    // Step 4: Send Confirmation Email
    // ------------------------------------------------------------------------

    try {
      await PlatformIntegrationService.sendEmail({
        to: validatedData.email,
        subject: `Your Download: ${validatedData.resourceTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1E3A5F;">Thank You for Downloading!</h2>
            <p>Hi ${validatedData.name},</p>
            <p>Thank you for your interest in our resource: <strong>${validatedData.resourceTitle}</strong></p>
            <p>Your download should begin automatically. If it doesn't, you can access it using the link below:</p>
            <p style="margin: 30px 0;">
              <a href="${validatedData.downloadUrl}" 
                 style="background-color: #FF6B35; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                Download Resource
              </a>
            </p>
            <p>We hope you find this resource valuable. If you have any questions or would like to learn more about HealthAI, please don't hesitate to reach out.</p>
            <p style="margin-top: 30px;">
              <strong>Stay Connected:</strong><br/>
              Subscribe to our newsletter for more insights and updates about healthcare technology.
            </p>
            <p style="color: #666; font-size: 12px; margin-top: 30px;">
              HealthAI Platform - Transforming Healthcare with AI
            </p>
          </div>
        `,
        text: `Thank You for Downloading!\n\nHi ${validatedData.name},\n\nThank you for your interest in our resource: ${validatedData.resourceTitle}\n\nYour download should begin automatically. If it doesn't, you can access it here:\n${validatedData.downloadUrl}\n\nWe hope you find this resource valuable. If you have any questions or would like to learn more about HealthAI, please don't hesitate to reach out.\n\nStay Connected:\nSubscribe to our newsletter for more insights and updates about healthcare technology.\n\nHealthAI Platform - Transforming Healthcare with AI`,
      });
    } catch (emailError) {
      console.error(
        "[API] Failed to send download confirmation email:",
        emailError,
      );
      // Don't fail the request if email fails
    }

    // ------------------------------------------------------------------------
    // Step 5: Send Notification to Marketing Team
    // ------------------------------------------------------------------------

    try {
      await PlatformIntegrationService.sendEmail({
        to: marketingConfig.leadCapture.notificationEmail,
        subject: `Resource Downloaded: ${validatedData.resourceTitle}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #FF6B35;">Resource Download Notification</h2>
            <p><strong>Resource:</strong> ${validatedData.resourceTitle}</p>
            <p><strong>Resource ID:</strong> ${validatedData.resourceId}</p>
            <p><strong>Downloaded By:</strong></p>
            <ul>
              <li><strong>Name:</strong> ${validatedData.name}</li>
              <li><strong>Email:</strong> ${validatedData.email}</li>
            </ul>
            <p><strong>IP Address:</strong> ${clientIp}</p>
            <p style="color: #666; font-size: 12px; margin-top: 30px;">
              Downloaded at: ${new Date().toLocaleString()}
            </p>
          </div>
        `,
        text: `Resource Download Notification\n\nResource: ${validatedData.resourceTitle}\nResource ID: ${validatedData.resourceId}\n\nDownloaded By:\n- Name: ${validatedData.name}\n- Email: ${validatedData.email}\n\nIP Address: ${clientIp}\n\nDownloaded at: ${new Date().toLocaleString()}`,
      });
    } catch (emailError) {
      console.error("[API] Failed to send notification email:", emailError);
      // Don't fail the request if email fails
    }

    // ------------------------------------------------------------------------
    // Step 6: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        downloadUrl: validatedData.downloadUrl,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 7: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/resources/download:", error);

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
 * Using custom rate limit: 10 requests per hour per IP
 */
export const POST = withRateLimit(
  resourceDownloadHandler,
  RateLimitPresets.auth, // 5 requests per 15 minutes = ~20 per hour (sufficient for downloads)
);
