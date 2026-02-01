/**
 * API Route Template
 *
 * MANDATORY: All API routes MUST follow this exact structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  ImagingOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema
 */
const ReleasedReportsQuerySchema = z.object({
  page: z.string().optional().default("1"),
  pageSize: z.string().optional().default("10"),
  type: z.enum(["all", "lab", "imaging"]).optional().default("all"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

interface ReleasedReport {
  id: string;
  reportNumber: string;
  reportDate: string;
  status: "released";
  type: "lab" | "imaging";
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    mrn: string;
    dateOfBirth: string;
    phone: string;
    email: string | null;
  };
  testsOrScans: string[];
  releasedAt: string;
  releasedBy: string;
  deliveryMode: string;
  hasCriticalValues?: boolean;
}

interface ReleasedReportsResponse {
  reports: ReleasedReport[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/reports/released
 *
 * Description: Get all released reports (lab and imaging) with filtering and pagination
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: page, pageSize, type, startDate, endDate, search
 *
 * Response:
 * - 200: { reports: [], total: number, page: number, pageSize: number, totalPages: number }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getReleasedReportsHandler(
  req: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract query params
    const { searchParams } = new URL(req.url);
    const queryParams = {
      page: searchParams.get("page") || "1",
      pageSize: searchParams.get("pageSize") || "10",
      type: searchParams.get("type") || "all",
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      search: searchParams.get("search") || undefined,
    };

    // Validate query params
    const validation = ReleasedReportsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { page, pageSize, type, startDate, endDate, search } =
      validation.data;
    const pageNum = parseInt(page);
    const pageSizeNum = parseInt(pageSize);

    // Build filters
    const filters = {
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      search: search || undefined,
      page: pageNum,
      pageSize: pageSizeNum,
    };

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    let allReports: ReleasedReport[] = [];
    let totalCount = 0;

    // Fetch lab results if needed
    if (type === "all" || type === "lab") {
      const labResults = await ResultService.getReleasedResults(
        user.tenantId,
        filters,
      );

      const labReports: ReleasedReport[] = labResults.results.map(
        (result: any) => ({
          id: result.id,
          reportNumber: result.reportNumber,
          reportDate: result.reportDate,
          status: "released" as const,
          type: "lab" as const,
          patient: {
            id: result.order.patient.id,
            firstName: result.order.patient.firstName,
            lastName: result.order.patient.lastName,
            mrn: result.order.patient.mrn,
            dateOfBirth: result.order.patient.dateOfBirth,
            phone: result.order.patient.phone,
            email: result.order.patient.email,
          },
          testsOrScans: result.items
            .map((item: any) => item.testName)
            .filter(Boolean),
          releasedAt: result.releasedAt,
          releasedBy: result.releasedBy?.name || "System",
          deliveryMode: result.deliveryMode || "portal",
          hasCriticalValues: result.hasCriticalValues,
        }),
      );

      allReports = [...allReports, ...labReports];
      totalCount += labResults.total;
    }

    // Fetch imaging results if needed
    if (type === "all" || type === "imaging") {
      const imagingResults =
        await ImagingOrderService.getReleasedImagingReports(
          user.tenantId,
          filters,
        );

      const imagingReports: ReleasedReport[] = imagingResults.reports.map(
        (order: any) => ({
          id: order.id,
          reportNumber: order.orderNumber,
          reportDate: order.reportDate || order.createdAt,
          status: "released" as const,
          type: "imaging" as const,
          patient: {
            id: order.patient.id,
            firstName: order.patient.firstName,
            lastName: order.patient.lastName,
            mrn: order.patient.mrn,
            dateOfBirth: order.patient.dateOfBirth,
            phone: order.patient.phone,
            email: order.patient.email,
          },
          testsOrScans: order.items
            .map((item: any) => item.scanType)
            .filter(Boolean),
          releasedAt: order.releasedAt,
          releasedBy: order.releasedBy?.name || "System",
          deliveryMode: order.deliveryMode || "portal",
        }),
      );

      allReports = [...allReports, ...imagingReports];
      totalCount += imagingResults.total;
    }

    // Sort by releasedAt DESC (newest first)
    allReports.sort(
      (a, b) =>
        new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime(),
    );

    // Apply pagination to merged results
    const startIndex = (pageNum - 1) * pageSizeNum;
    const endIndex = startIndex + pageSizeNum;
    const paginatedReports = allReports.slice(startIndex, endIndex);
    const totalPages = Math.ceil(totalCount / pageSizeNum);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    const response: ReleasedReportsResponse = {
      reports: paginatedReports,
      total: totalCount,
      page: pageNum,
      pageSize: pageSizeNum,
      totalPages,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/reports/released:", error);

    // Handle specific error types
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
 */
export const GET = withRateLimit(
  getReleasedReportsHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Types defined
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
