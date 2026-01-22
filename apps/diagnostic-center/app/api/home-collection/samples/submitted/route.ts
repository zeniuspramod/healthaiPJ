import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch lab orders that have been submitted but not yet received
    // This would typically filter by:
    // - collectionMode = "home_collection"
    // - sampleSubmittedAt IS NOT NULL (submitted)
    // - sampleReceivedAt IS NULL (not yet received)

    const samples = await HomeCollectionService.getSubmittedSamples(
      user.tenantId,
    );

    return NextResponse.json({
      samples,
      count: samples.length,
    });
  } catch (error: any) {
    console.error("Error fetching submitted samples:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch submitted samples" },
      { status: 500 },
    );
  }
}
