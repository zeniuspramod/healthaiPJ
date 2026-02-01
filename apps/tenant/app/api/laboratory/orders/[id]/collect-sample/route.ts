import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantLaboratoryService } from "@/lib/services/tenant-laboratory-service"

// POST /api/laboratory/orders/[id]/collect-sample - Collect sample for lab order
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { collectedBy, notes } = body

    // Validate required fields
    if (!collectedBy) {
      return NextResponse.json({ error: "Collected by is required" }, { status: 400 })
    }

    const updatedOrder = await TenantLaboratoryService.collectSample(session.user.tenantId!, id, collectedBy, notes)

    return NextResponse.json(updatedOrder)
  } catch (error: any) {
    console.error("Error collecting sample:", error)

    if (error.message === "Lab order not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (error.message?.startsWith("Cannot collect sample")) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Failed to collect sample" }, { status: 500 })
  }
}
