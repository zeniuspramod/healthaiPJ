import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
} from "@healthai/services";

/**
 * GET /api/home-collection/appointments
 * List home collection appointments with filtering support
 *
 * Query Parameters:
 * - date: ISO date string (optional) - filter by specific date
 * - startDate, endDate: ISO date strings (optional) - filter by date range
 * - areaCode: string (optional) - filter by pincode/area code
 * - status: string (optional) - filter by appointment status
 * - phlebotomistId: string (optional) - filter by assigned phlebotomist
 * - routeId: string (optional) - filter by route ID
 * - patientSearch: string (optional) - search by patient name or phone
 * - page: number (optional) - page number for pagination (default: 1)
 * - pageSize: number (optional) - items per page (default: 50)
 *
 * Response:
 * {
 *   appointments: Array<{
 *     id: string
 *     appointmentNumber: string
 *     appointmentDate: string
 *     appointmentTime: string
 *     patient: { id, firstName, lastName, phone }
 *     collectionAddress: string
 *     collectionPincode: string
 *     collectionLandmark?: string
 *     homeCollectionSlot: { id, areaCode, areaName, timeWindow, routeId, phlebotomistId, routeStatus }
 *     labOrder?: { id, orderNumber, barcodeNumber, status, phlebotomistId, routeId, items }
 *     status: string
 *   }>
 *   total: number
 *   page: number
 *   pageSize: number
 *   totalPages: number
 * }
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);

    // Parse query parameters
    const dateParam = searchParams.get("date");
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");
    const areaCode = searchParams.get("areaCode");
    const status = searchParams.get("status");
    const phlebotomistId = searchParams.get("phlebotomistId");
    const routeId = searchParams.get("routeId");
    const patientSearch = searchParams.get("patientSearch");
    const pageParam = searchParams.get("page");
    const pageSizeParam = searchParams.get("pageSize");

    // Build filters object
    const filters: any = {};

    // Date filtering - single date takes precedence over date range
    if (dateParam) {
      try {
        filters.date = new Date(dateParam);
        if (isNaN(filters.date.getTime())) {
          return NextResponse.json(
            { error: "Invalid date format. Use ISO date string (YYYY-MM-DD)" },
            { status: 400 },
          );
        }
      } catch (error) {
        return NextResponse.json(
          { error: "Invalid date format. Use ISO date string (YYYY-MM-DD)" },
          { status: 400 },
        );
      }
    } else if (startDateParam && endDateParam) {
      try {
        const startDate = new Date(startDateParam);
        const endDate = new Date(endDateParam);

        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
          return NextResponse.json(
            {
              error:
                "Invalid date range format. Use ISO date strings (YYYY-MM-DD)",
            },
            { status: 400 },
          );
        }

        if (startDate > endDate) {
          return NextResponse.json(
            { error: "Start date must be before or equal to end date" },
            { status: 400 },
          );
        }

        filters.dateRange = { start: startDate, end: endDate };
      } catch (error) {
        return NextResponse.json(
          {
            error:
              "Invalid date range format. Use ISO date strings (YYYY-MM-DD)",
          },
          { status: 400 },
        );
      }
    }

    // Area code filtering
    if (areaCode) {
      filters.areaCode = areaCode;
    }

    // Status filtering
    if (status) {
      filters.status = status;
    }

    // Phlebotomist filtering
    if (phlebotomistId) {
      // Handle special value "current" to filter by logged-in user
      if (phlebotomistId === "current") {
        filters.phlebotomistId = user.id;
      } else {
        filters.phlebotomistId = phlebotomistId;
      }
    }

    // Route filtering
    if (routeId) {
      filters.routeId = routeId;
    }

    // Patient search
    if (patientSearch) {
      filters.patientSearch = patientSearch;
    }

    // Pagination
    if (pageParam) {
      const page = parseInt(pageParam, 10);
      if (isNaN(page) || page < 1) {
        return NextResponse.json(
          { error: "Invalid page number. Must be a positive integer" },
          { status: 400 },
        );
      }
      filters.page = page;
    }

    if (pageSizeParam) {
      const pageSize = parseInt(pageSizeParam, 10);
      if (isNaN(pageSize) || pageSize < 1 || pageSize > 100) {
        return NextResponse.json(
          { error: "Invalid page size. Must be between 1 and 100" },
          { status: 400 },
        );
      }
      filters.pageSize = pageSize;
    }

    // Call HomeCollectionService to get appointments
    const result = await HomeCollectionService.getAppointments(
      user.tenantId,
      filters,
    );

    // Calculate pagination metadata
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 50;
    const totalPages = Math.ceil(result.total / pageSize);

    // Return formatted response
    return NextResponse.json(
      {
        appointments: result.appointments,
        total: result.total,
        page,
        pageSize,
        totalPages,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      },
    );
  } catch (error: any) {
    console.error("Error fetching home collection appointments:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
