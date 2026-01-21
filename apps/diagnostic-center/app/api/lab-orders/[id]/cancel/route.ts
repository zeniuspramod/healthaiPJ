import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const tenantId = user.tenantId;
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Check if order exists and can be cancelled
    const order = await db.labOrder.findFirst({
      where: { id, tenantId },
    });

    if (!order) {
      return new NextResponse("Lab order not found", { status: 404 });
    }

    // Only allow cancellation of pending or collecting orders
    if (!["pending", "collecting"].includes(order.status)) {
      return new NextResponse(
        "Cannot cancel order in current status: " + order.status,
        { status: 400 },
      );
    }

    // Update order status to cancelled
    const cancelledOrder = await db.labOrder.update({
      where: { id },
      data: {
        status: "cancelled",
      },
    });

    return NextResponse.json({
      success: true,
      order: cancelledOrder,
    });
  } catch (error: any) {
    console.error("Error cancelling lab order:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const tenantId = user.tenantId;
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Check if order exists
    const order = await db.labOrder.findFirst({
      where: { id, tenantId },
    });

    if (!order) {
      return new NextResponse("Lab order not found", { status: 404 });
    }

    // Only allow deletion of pending or collected orders (safety check)
    if (!["pending", "collected"].includes(order.status)) {
      return new NextResponse(
        "Can only delete pending or collected orders. Use cancel for other statuses.",
        { status: 400 },
      );
    }

    // Delete in correct order (foreign key constraints)
    await db.labOrderItem.deleteMany({
      where: { orderId: id },
    });

    await db.sampleTracking.deleteMany({
      where: { orderId: id },
    });

    await db.labResult.deleteMany({
      where: { orderId: id },
    });

    await db.labOrder.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Lab order deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting lab order:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
