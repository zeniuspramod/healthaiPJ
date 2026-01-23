import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";
import { LabOrderService } from "@healthai/services";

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
    const { action } = body;

    const tenantId = user.tenantId;
    const userId = user.id;

    let result;

    switch (action) {
      case "start_collection":
        result = await LabOrderService.markSampleCollectionStarted(
          tenantId,
          id,
          userId,
        );
        break;

      case "complete_collection":
        result = await LabOrderService.markSampleCollected(
          tenantId,
          id,
          userId,
        );
        break;

      case "start_processing":
        result = await LabOrderService.markProcessingStarted(
          tenantId,
          id,
          userId,
        );
        break;

      case "complete_processing":
        result = await LabOrderService.markProcessingCompleted(
          tenantId,
          id,
          userId,
        );
        break;

      case "verify_results":
        result = await LabOrderService.markResultsVerified(
          tenantId,
          id,
          userId,
        );
        break;

      case "release_results":
        result = await LabOrderService.markResultsReleased(
          tenantId,
          id,
          userId,
        );
        break;

      default:
        return new NextResponse("Invalid action", { status: 400 });
    }

    // Emit Socket.IO event for real-time updates
    try {
      const { SocketEvents } = await import("@/lib/socket/socket-events");
      SocketEvents.emitQueueItemAdded(tenantId, {
        queueToken: result.queueToken || "",
        patientId: result.patientId,
        orderId: result.id,
        type: "lab",
      });

      // Trigger full refresh
      const { emitQueueUpdate } = await import("@/lib/socket-server");
      emitQueueUpdate(tenantId, { type: "lab" });
    } catch (socketError) {
      console.error("Socket.IO event failed:", socketError);
      // Don't fail the request if socket fails
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error updating lab order:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export async function GET(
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

    // Fetch the lab order with all necessary relations
    const order = await db.labOrder.findUnique({
      where: { id, tenantId },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            gender: true,
            age: true,
            mrn: true,
          },
        },
        items: {
          include: {
            test: {
              select: {
                id: true,
                name: true,
                code: true,
                sampleType: true,
                criticalValueMin: true,
                criticalValueMax: true,
                parameters: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    unit: true,
                    minValue: true,
                    maxValue: true,
                  },
                },
              },
            },
            package: {
              select: {
                id: true,
                name: true,
                code: true,
                tests: {
                  select: {
                    test: {
                      select: {
                        id: true,
                        name: true,
                        code: true,
                        parameters: {
                          select: {
                            id: true,
                            name: true,
                            code: true,
                            unit: true,
                            minValue: true,
                            maxValue: true,
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        results: {
          select: {
            id: true,
            reportNumber: true,
            reportDate: true,
            status: true,
            hasCriticalValues: true,
          },
        },
        samples: {
          select: {
            id: true,
            barcodeNumber: true,
            sampleType: true,
            status: true,
            collectedAt: true,
            collectedBy: true,
          },
        },
      },
    });

    if (!order) {
      return new NextResponse("Order not found", { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error: any) {
    console.error("Error fetching lab order:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
