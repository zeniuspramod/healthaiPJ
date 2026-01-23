import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

async function getHandler() {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const rawQueue = await ImagingOrderService.getActiveQueue(user.tenantId);

    const queue = rawQueue.map((order: any) => ({
      id: order.id,
      token: order.queueToken || order.orderNumber,
      patientName: order.patient
        ? `${order.patient.firstName} ${order.patient.lastName}`
        : "Unknown",
      timestamp: order.createdAt,
      status: order.status,
      services:
        order.items || (order.serviceName ? [{ name: order.serviceName }] : []),
    }));

    return NextResponse.json({ queue });
  } catch (error: any) {
    console.error("Error fetching imaging queue:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
