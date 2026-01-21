import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@healthai/database";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { barcodeNumber, reason } = body;

    if (!barcodeNumber || !reason) {
      return NextResponse.json(
        { error: "Barcode number and reason are required" },
        { status: 400 },
      );
    }

    // Find the lab order
    const labOrder = await prisma.labOrder.findFirst({
      where: {
        barcodeNumber,
        collectionMode: "home_collection",
      },
    });

    if (!labOrder) {
      return NextResponse.json({ error: "Sample not found" }, { status: 404 });
    }

    // Update lab order status to rejected
    await prisma.labOrder.update({
      where: { id: labOrder.id },
      data: {
        status: "rejected",
        rejectionReason: reason,
        rejectedAt: new Date(),
        rejectedBy: session.user.id,
      },
    });

    // Update sample tracking if exists
    await prisma.sampleTracking.updateMany({
      where: { labOrderId: labOrder.id },
      data: {
        status: "rejected",
        rejectionReason: reason,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Sample rejected successfully",
    });
  } catch (error: any) {
    console.error("Error rejecting sample:", error);
    return NextResponse.json(
      { error: error.message || "Failed to reject sample" },
      { status: 500 },
    );
  }
}
