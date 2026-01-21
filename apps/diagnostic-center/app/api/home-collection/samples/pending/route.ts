import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { HomeCollectionService } from "@healthai/services";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const homeCollectionService = new HomeCollectionService();

    // Get current phlebotomist's ID
    const phlebotomistId = session.user.id;

    // Fetch lab orders with status="collected" that haven't been submitted yet
    // This would typically filter by:
    // - collectionMode = "home_collection"
    // - status = "collected" (sample collected but not submitted)
    // - phlebotomistId = current user
    // - sampleSubmittedAt IS NULL

    const samples =
      await homeCollectionService.getPendingSamples(phlebotomistId);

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
