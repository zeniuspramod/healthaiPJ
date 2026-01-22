import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";

// POST /api/appointments/[id]/payment - Process payment for appointment
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id: appointmentId } = await params;
    const tenantId = user.tenantId;
    const { db } = await getDiagnosticTenantContext(tenantId);
    const body = await req.json();

    const { amount, paymentMethod, status } = body;

    // Get the appointment
    const appointment = await db.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        patient: true,
      },
    });

    if (!appointment) {
      return new NextResponse("Appointment not found", { status: 404 });
    }

    // Get the lab order if this is a lab appointment
    let labOrder = null;
    if (appointment.serviceType === "lab" && appointment.serviceId) {
      labOrder = await db.labOrder.findUnique({
        where: { id: appointment.serviceId },
      });
    }

    if (!labOrder) {
      return new NextResponse("No lab order found for this appointment", {
        status: 404,
      });
    }

    // Generate unique receipt number
    const receiptNumber = `RCP-${Date.now()}-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    // Create payment record
    const payment = await db.payment.create({
      data: {
        tenantId,
        orderId: labOrder.id,
        patientId: appointment.patientId,
        totalAmount: amount,
        paidAmount: amount,
        balanceAmount: 0,
        paymentMethod,
        paymentStatus: status,
        collectedBy: user.id,
        collectedAt: new Date(),
        receiptNumber,
      },
    });

    // Update lab order payment status
    await db.labOrder.update({
      where: { id: labOrder.id },
      data: {
        paymentStatus: status,
      },
    });

    // Update appointment status
    await db.appointment.update({
      where: { id: appointmentId },
      data: {
        status: "completed",
      },
    });

    return NextResponse.json({
      success: true,
      payment,
    });
  } catch (error: any) {
    console.error("Error processing payment:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}
