import { NextRequest, NextResponse } from "next/server";
import { getDiagnosticTenantContext } from "@healthai/database";
import { getCurrentUser } from "@/lib/auth";

/**
 * GET /api/states
 * Get list of states for a country
 *
 * Query params:
 * - countryCode: ISO-2 country code (default: "IN" for India)
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const countryCode = searchParams.get("countryCode") || "IN";

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    const states = await db.state.findMany({
      where: {
        countryCode,
      },
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json(states, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400", // Cache for 1 hour
      },
    });
  } catch (error: any) {
    console.error("Error fetching states:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
