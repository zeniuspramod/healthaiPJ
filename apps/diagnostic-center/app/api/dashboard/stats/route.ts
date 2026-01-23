import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DashboardService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

/**
 * GET /api/dashboard/stats
 *
 * Returns comprehensive dashboard statistics including:
 * - Appointment counts (today, completed)
 * - Lab order stats (pending results, sample collection)
 * - Patient count
 * - Revenue (today, week, month)
 * - Analytics metrics (TAT, waiting time, processing time, etc.)
 *
 * @returns Dashboard statistics object
 */
async function getHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // ✅ COMPLIANT: Use service layer
    const stats = await DashboardService.getDashboardStats(user.tenantId);
    return NextResponse.json(stats);
  } catch (error: any) {
    console.error("Error fetching dashboard stats:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

// ✅ COMPLIANT: Add rate limiting
export const GET = withRateLimit(getHandler, RateLimitPresets.general);
