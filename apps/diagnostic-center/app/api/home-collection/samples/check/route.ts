import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@healthai/database";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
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

    // Check if sample has already been received
    const labOrder = await prisma.labOrder.findFirst({
      where: {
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
