import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantLaboratoryService } from "@/lib/services/tenant-laboratory-service"

// GET /api/laboratory/orders/[id] - Get specific lab order
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const order = await TenantLaboratoryService.findOrderByIdWithDetails(session.user.tenantId!, id)

    if (!order) {
      return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
    }

    return NextResponse.json(order)
  } catch (error) {
    console.error("Error fetching lab order:", error)
    return NextResponse.json({ error: "Failed to fetch lab order" }, { status: 500 })
  }
}

// PATCH /api/laboratory/orders/[id] - Update lab order status
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { status } = body

    const updateData: any = {}
    if (status) {
      updateData.status = status
    }

    const order = await TenantLaboratoryService.updateOrder(session.user.tenantId!, id, updateData)

    return NextResponse.json(order)
  } catch (error: any) {
    console.error("Error updating lab order:", error)

    if (error.message === "Lab order not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json({ error: "Failed to update lab order" }, { status: 500 })
  }
}

// DELETE /api/laboratory/orders/[id] - Cancel lab order
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const order = await TenantLaboratoryService.cancelOrder(session.user.tenantId!, id)

    return NextResponse.json(order)
  } catch (error: any) {
    console.error("Error cancelling lab order:", error)

    if (error.message === "Lab order not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (error.message === "Cannot cancel completed order") {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Failed to cancel lab order" }, { status: 500 })
  }
}
