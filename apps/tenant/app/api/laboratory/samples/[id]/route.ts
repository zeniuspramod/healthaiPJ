import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// PATCH /api/laboratory/samples/[id] - Update sample status
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { status, rejectionReason, notes } = body

        const db = await getDbClient()

        // Verify sample exists and belongs to tenant
        const existingSample = await db.labSample.findUnique({
            where: { id },
        })

        if (!existingSample) {
            return NextResponse.json({ error: "Lab sample not found" }, { status: 404 })
        }

        if (existingSample.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const updateData: any = {}

        if (status) {
            updateData.status = status

            // If receiving sample, set received date and by
            if (status === "received") {
                updateData.receivedDate = new Date()
                updateData.receivedBy = session.user.name
            }
        }

        if (rejectionReason) {
            updateData.rejectionReason = rejectionReason
        }

        if (notes) {
            updateData.notes = notes
        }

        const sample = await db.labSample.update({
            where: { id },
            data: updateData,
            include: {
                labOrder: {
                    include: {
                        patient: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                mrn: true,
                            },
                        },
                    },
                },
            },
        })

        // Update lab order status if sample is received
        if (status === "received" || status === "processing") {
            await db.labOrder.update({
                where: { id: existingSample.labOrderId },
                data: { status: "in-progress" },
            })
        }

        return NextResponse.json(sample)
    } catch (error) {
        console.error("Error updating lab sample:", error)
        return NextResponse.json({ error: "Failed to update lab sample" }, { status: 500 })
    }
}
