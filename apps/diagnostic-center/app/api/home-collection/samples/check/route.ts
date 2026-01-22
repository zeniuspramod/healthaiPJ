import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const barcode = searchParams.get("barcode");

    if (!barcode) {
      return NextResponse.json(
        { error: "Barcode is required" },
        { status: 400 },
      );
    }

    // Get tenant-specific database context
    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // Check if sample has already been received
    const labOrder = await db.labOrder.findFirst({
      where: {
        tenantId: user.tenantId,
        barcodeNumber: barcode,
        collectionMode: "home_collection",
      },
      select: {
        id: true,
        sampleReceivedAt: true,
        status: true,
      },
    });

    if (!labOrder) {
      return NextResponse.json({
        found: false,
        alreadyReceived: false,
      });
    }

    return NextResponse.json({
      found: true,
      alreadyReceived: labOrder.sampleReceivedAt !== null,
      status: labOrder.status,
    });
  } catch (error: any) {
    console.error("Error checking sample:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check sample" },
      { status: 500 },
    );
  }
}
