import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
} from "@healthai/services";

/**
 * GET /api/home-collection/metrics
 * Get collection efficiency metrics with filtering support
 *
 * Query Parameters:
 * - startDate: ISO date string (required) - start of date range
 * - endDate: ISO date string (required) - end of date range
 * - areaCode: string (optional) - filter by pincode/area code
 * - phlebotomistId: string (optional) - filter by phlebotomist
 *
 * Response:
 * {
 *   totalCollections: number
 *   completedCollections: number
 *   cancelledCollections: number
 *   cancellationRate: number
 *   averageCollectionsPerRoute: number
 *   averageTimePerCollection: number
 *   phlebotomistPerformance: Array<{
 *     phlebotomistId: string
 *     name: string
 *     collectionsCompleted: number
 *     averageTime: number
 *   }>
 *   statusBreakdown: {
 *     scheduled: number
 *     en_route: number
 *     collected: number
 *     completed: number
 *     cancelled: number
 *   }
 *   areaBreakdown: Array<{
 *     areaCode: string
 *     areaName: string
 *     totalCollections: number
 *     completedCollections: number
 *   }>
 * }
 *
 * Rate Limit: 60 requests/minute
 * Validates: Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7
 */
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);

    // Parse required query parameters
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    // Validate required parameters
    if (!startDateParam || !endDateParam) {
      return NextResponse.json(
        { error: "Both startDate and endDate are required" },
        { status: 400 },
      );
    }

    // Parse and validate dates
    let startDate: Date;
    let endDate: Date;

    try {
      startDate = new Date(startDateParam);
      endDate = new Date(endDateParam);

      if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid date format. Use ISO date strings (YYYY-MM-DD)" },
          { status: 400 },
        );
      }

      if (startDate > endDate) {
        return NextResponse.json(
          { error: "Start date must be before or equal to end date" },
          { status: 400 },
        );
      }
    } catch (error) {
      return NextResponse.json(
        { error: "Invalid date format. Use ISO date strings (YYYY-MM-DD)" },
        { status: 400 },
      );
    }

    // Parse optional query parameters
    const areaCode = searchParams.get("areaCode");
    const phlebotomistId = searchParams.get("phlebotomistId");

    // Build filters object
    const filters: any = {
      dateRange: { start: startDate, end: endDate },
    };

    // Add optional filters
    if (areaCode) {
      filters.areaCode = areaCode;
    }

    if (phlebotomistId) {
      filters.phlebotomistId = phlebotomistId;
    }

    // Call HomeCollectionService to get metrics
    const metrics = await HomeCollectionService.getMetrics(
      user.tenantId,
      filters,
    );

    // Return formatted response
    return NextResponse.json(metrics, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error: any) {
    console.error("Error fetching home collection metrics:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
