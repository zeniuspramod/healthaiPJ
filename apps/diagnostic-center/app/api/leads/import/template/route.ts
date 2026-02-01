import { NextResponse } from "next/server";
import {
  CSVImportService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - no request body

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No type definitions needed

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/leads/import/template
 *
 * Description: Download CSV template for lead import
 *
 * Authentication: Optional (public template)
 * Authorization: None required
 *
 * Request:
 * - None
 *
 * Response:
 * - 200: CSV file download
 * - 500: Server error
 *
 * PWA: Cache for 1 hour (template rarely changes)
 * Rate Limit: 60 requests per minute
 */
async function getTemplateHandler(): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Optional for this endpoint)
  // ------------------------------------------------------------------------
  // No authentication required for template download

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  // No input validation needed

  try {
    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const columns = [
      { name: "firstName", example: "Rajesh" },
      { name: "lastName", example: "Kumar" },
      { name: "phone", example: "+919876543210" },
      { name: "email", example: "rajesh@email.com" },
      { name: "age", example: "45" },
      { name: "gender", example: "male" },
      { name: "city", example: "Mumbai" },
      { name: "pincode", example: "400001" },
      { name: "interestedTests", example: "Blood Test,X-Ray" },
      { name: "budget", example: "5000-10000" },
      { name: "notes", example: "Referred by Dr. Sharma" },
    ];

    const csvBlob = CSVImportService.generateTemplate(
      columns,
      "patient_leads_template.csv",
    );

    const buffer = await csvBlob.arrayBuffer();

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition":
          'attachment; filename="patient_leads_template.csv"',
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Template generation error:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to generate template" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(getTemplateHandler, RateLimitPresets.general);
