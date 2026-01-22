import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user || !user.tenantId) {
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

    // Get tenant-specific database context
    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // Find the lab order
    const labOrder = await db.labOrder.findFirst({
      where: {
        tenantId: user.tenantId,
        barcodeNumber,
        collectionMode: "home_collection",
      },
    });

    if (!labOrder) {
      return NextResponse.json({ error: "Sample not found" }, { status: 404 });
    }

    // Update lab order status to rejected
    await db.labOrder.update({
      where: { id: labOrder.id },
      data: {
        status: "rejected",
      },
    });

    // Update sample tracking with rejection details
    await db.sampleTracking.updateMany({
      where: { orderId: labOrder.id },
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
