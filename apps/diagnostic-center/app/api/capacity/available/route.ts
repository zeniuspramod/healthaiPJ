import { NextRequest, NextResponse } from "next/server";
import { CapacityService } from "@healthai/services";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import { getCurrentUser } from "@/lib/auth";

/**
 * GET /api/capacity/available
 * Get available capacity for a service type and date
 * Query params: serviceType, date
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serviceType = searchParams.get("serviceType");
    const dateStr = searchParams.get("date");

    if (!serviceType || !dateStr) {
      return NextResponse.json(
        { error: "serviceType and date are required" },
        { status: 400 },
      );
    }

    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
      return NextResponse.json(
        { error: "Invalid date format" },
        { status: 400 },
      );
    }

    const capacity = await CapacityService.getAvailableCapacity(
      user.tenantId,
      serviceType,
      date,
    );

    // Transform response to match SlotSelection component interface
    const transformedSlots = capacity.map((block) => {
      // Extract start time from hourBlock (e.g., "09:00-10:00" -> "09:00")
      const [startTime, endTime] = block.hourBlock.split("-");

      return {
        id: block.id,
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        available: block.isAvailable && block.availableCapacity > 0,
        fastingSupported: true, // All morning slots support fasting
        capacity: {
          max: block.totalCapacity,
          current: block.scheduledCount + block.walkinCount,
          remaining: block.availableCapacity,
        },
        capacityBlockId: block.id,
        hourBlock: block.hourBlock,
      };
    });

    return NextResponse.json(transformedSlots);
  } catch (error) {
    console.error("[API] Error fetching capacity:", error);
    return NextResponse.json(
      { error: "Failed to fetch capacity" },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
