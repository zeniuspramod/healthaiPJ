import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { CapacityService } from "@healthai/services";
import { withRateLimit, RateLimitPresets } from "@healthai/services";

/**
 * GET /api/capacity
 * List capacity blocks with pagination and filters
 */
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);

    // Extract filters from query parameters
    const filters = {
      page: parseInt(searchParams.get("page") || "1"),
      pageSize: parseInt(searchParams.get("pageSize") || "20"),
      date: searchParams.get("date") || undefined,
      serviceType: searchParams.get("serviceType") || undefined,
      status: searchParams.get("status") || undefined,
    };

    // Call service method
    const result = await CapacityService.getCapacityBlocks(
      user.tenantId,
      filters,
    );

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error fetching capacity blocks:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
