import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get current phlebotomist's ID
    const phlebotomistId = user.id;

    // Fetch lab orders with status="collected" that haven't been submitted yet
    // This would typically filter by:
    // - collectionMode = "home_collection"
    // - status = "collected" (sample collected but not submitted)
    // - phlebotomistId = current user
    // - sampleSubmittedAt IS NULL

    const samples = await HomeCollectionService.getPendingSamples(
      user.tenantId,
      phlebotomistId,
    );

    return NextResponse.json({
      samples,
      count: samples.length,
    });
  } catch (error: any) {
    console.error("Error fetching pending samples:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch pending samples" },
      { status: 500 },
    );
  }
}
