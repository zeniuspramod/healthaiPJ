import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET /api/laboratory/orders/[id] - Get specific lab order
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient()

        const order = await db.labOrder.findUnique({
            where: { id },
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true,
                    },
                },
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                samples: true,
                results: {
                    include: {
                        resultItems: true,
                    },
                },
            },
        })

        if (!order) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        // Verify tenant access
        if (order.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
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

        const db = await getDbClient()

        // Verify order exists and belongs to tenant
        const existingOrder = await db.labOrder.findUnique({
            where: { id },
        })

        if (!existingOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        if (existingOrder.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const updateData: any = {}

        if (status) {
            updateData.status = status
        }



        const order = await db.labOrder.update({
            where: { id },
            data: updateData,
        })

        return NextResponse.json(order)
    } catch (error) {
        console.error("Error updating lab order:", error)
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

        const db = await getDbClient()

        // Verify order exists and belongs to tenant
        const existingOrder = await db.labOrder.findUnique({
            where: { id },
        })

        if (!existingOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        if (existingOrder.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Only allow cancellation if not completed
        if (existingOrder.status === "completed") {
            return NextResponse.json({ error: "Cannot cancel completed order" }, { status: 400 })
        }

        const order = await db.labOrder.update({
            where: { id },
            data: { status: "cancelled" },
        })

        return NextResponse.json(order)
    } catch (error) {
        console.error("Error cancelling lab order:", error)
        return NextResponse.json({ error: "Failed to cancel lab order" }, { status: 500 })
    }
}
