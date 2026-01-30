import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET /api/laboratory/imaging/[id] - Get specific imaging order
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const db = await getDbClient()
        const order = await db.imagingOrder.findUnique({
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
            },
        })

        if (!order) {
            return NextResponse.json({ error: "Imaging order not found" }, { status: 404 })
        }

        // Verify tenant access
        if (order.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        return NextResponse.json(order)
    } catch (error) {
        console.error("Error fetching imaging order:", error)
        return NextResponse.json({ error: "Failed to fetch imaging order" }, { status: 500 })
    }
}

// PATCH /api/laboratory/imaging/[id] - Update imaging order
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { status, findings, impression, radiologistNotes, completedDate, scheduledDate } = body

        const db = await getDbClient()
        // Verify order exists and belongs to tenant
        const existingOrder = await db.imagingOrder.findUnique({
            where: { id },
        })

        if (!existingOrder) {
            return NextResponse.json({ error: "Imaging order not found" }, { status: 404 })
        }

        if (existingOrder.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const updateData: any = {}

        if (status) {
            updateData.status = status
        }

        if (findings) {
            updateData.findings = findings
        }

        if (impression) {
            updateData.impression = impression
        }

        if (radiologistNotes) {
            updateData.radiologistNotes = radiologistNotes
        }

        if (completedDate) {
            updateData.completedDate = new Date(completedDate)
        }

        if (scheduledDate) {
            updateData.scheduledDate = new Date(scheduledDate)
        }

        // If findings are being added, mark as completed
        if (findings && !status) {
            updateData.status = "completed"
            updateData.completedDate = new Date()
        }

        const order = await db.imagingOrder.update({
            where: { id },
            data: updateData,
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

        return NextResponse.json(order)
    } catch (error) {
        console.error("Error updating imaging order:", error)
        return NextResponse.json({ error: "Failed to update imaging order" }, { status: 500 })
    }
}
