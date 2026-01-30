import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// POST /api/laboratory/orders/[id]/collect-sample - Collect sample for lab order
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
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

        const db = await getDbClient()

        // Check if order exists
        const order = await db.labOrder.findUnique({
            where: { id },
        })

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 })
        }

        // Check if order belongs to the tenant
        if (order.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Check if order is in correct status
        if (order.status !== "ordered") {
            return NextResponse.json(
                { error: `Cannot collect sample for order with status: ${order.status}` },
                { status: 400 }
            )
        }

        // Update order status and record collection details
        const updatedOrder = await db.labOrder.update({
            where: { id },
            data: {
                status: "sample-collected",
                collectionDate: new Date(),
                notes: notes ? `Sample collected by: ${collectedBy}. ${notes}` : `Sample collected by: ${collectedBy}`,
            },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        })

        return NextResponse.json(updatedOrder)
    } catch (error) {
        console.error("Error collecting sample:", error)
        return NextResponse.json({ error: "Failed to collect sample" }, { status: 500 })
    }
}
