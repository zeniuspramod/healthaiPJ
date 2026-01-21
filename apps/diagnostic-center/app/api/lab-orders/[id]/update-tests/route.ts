import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const { tests } = body;

    if (!tests || !Array.isArray(tests)) {
      return new NextResponse("Invalid tests data", { status: 400 });
    }

    const tenantId = user.tenantId;
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Fetch the lab order
    const labOrder = await db.labOrder.findFirst({
      where: { id, tenantId },
      include: { items: true },
    });

    if (!labOrder) {
      return new NextResponse("Lab order not found", { status: 404 });
    }

    // Delete existing items
    await db.labOrderItem.deleteMany({
      where: { labOrderId: id },
    });

    // Create new items
    const newItems = await Promise.all(
      tests.map(async (test: any) => {
        return db.labOrderItem.create({
          data: {
            labOrderId: id,
            itemType: "test",
            testId: test.testId,
            name: test.name,
            price: test.price,
          },
        });
      }),
    );

    // Update total amount
    const totalAmount = tests.reduce(
      (sum: number, test: any) => sum + test.price,
      0,
    );
    await db.labOrder.update({
      where: { id },
      data: {
        totalAmount,
        netAmount: totalAmount,
      },
    });

    // Fetch updated order
    const updatedOrder = await db.labOrder.findFirst({
      where: { id },
      include: {
        items: {
          include: {
            test: true,
          },
        },
      },
    });

    return NextResponse.json(updatedOrder);
  } catch (error: any) {
    console.error("Error updating lab order tests:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
