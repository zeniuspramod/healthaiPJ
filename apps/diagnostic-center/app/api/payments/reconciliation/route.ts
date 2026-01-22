import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

import { getDiagnosticTenantContext } from "@healthai/database";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate")
      ? new Date(searchParams.get("startDate")!)
      : new Date(new Date().setHours(0, 0, 0, 0));
    const endDate = searchParams.get("endDate")
      ? new Date(searchParams.get("endDate")!)
      : new Date();

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    const payments = await db.payment.findMany({
      where: {
        tenantId: user.tenantId,
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Fetch patient names separately
    const patientIds = Array.from(new Set(payments.map((p) => p.patientId)));
    const patients = await db.patient.findMany({
      where: {
        id: { in: patientIds },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
      },
    });
    const patientMap = new Map(patients.map((p) => [p.id, p]));

    const formattedPayments = payments.map((payment) => {
      const patient = patientMap.get(payment.patientId);
      return {
        id: payment.id,
        date: payment.createdAt,
        receiptNumber: payment.receiptNumber,
        patientName: patient
          ? `${patient.firstName} ${patient.lastName}`.trim()
          : "Unknown",
        amount: payment.paidAmount,
        method: payment.paymentMethod,
        status: payment.paymentStatus,
        transactionId: payment.upiTransactionId || payment.cardLast4,
      };
    });

    return NextResponse.json(formattedPayments);
  } catch (error) {
    console.error("Error fetching payment reconciliation:", error);
    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 },
    );
  }
}
