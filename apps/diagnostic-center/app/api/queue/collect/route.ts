import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { queueId, sampleDetails } = await req.json();

    if (!queueId) {
      return new NextResponse("Queue ID is required", { status: 400 });
    }

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // Update lab order status (queue is managed through LabOrder.queueToken)
    await db.labOrder.update({
      where: {
        id: queueId,
        tenantId: user.tenantId,
      },
      data: {
        status: "collected",
        sampleCollectedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      message: "Sample collected successfully",
    });
  } catch (error: any) {
    console.error("Error collecting sample:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
