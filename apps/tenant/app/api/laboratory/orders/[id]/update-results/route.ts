import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// POST /api/laboratory/orders/[id]/update-results - Update results and complete order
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
        const { results, interpretation, reportedBy, criticalValues } = body

        // Validate required fields
        if (!results || !Array.isArray(results) || results.length === 0) {
            return NextResponse.json({ error: "Results are required" }, { status: 400 })
        }

        if (!reportedBy) {
            return NextResponse.json({ error: "Reported by is required" }, { status: 400 })
        }

        const db = await getDbClient()

        // Check if order exists
        const order = await db.labOrder.findUnique({
            where: { id },
            include: {
                patient: true,
            },
        })

        if (!order) {
            return NextResponse.json({ error: "Order not found" }, { status: 404 })
        }

        // Check if order belongs to the tenant
        if (order.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Check if order is in correct status (sample must be collected)
        if (order.status !== "sample-collected" && order.status !== "in-progress") {
            return NextResponse.json(
                { error: `Cannot update results for order with status: ${order.status}` },
                { status: 400 }
            )
        }

        // Create lab result with result items in a transaction
        const labResult = await db.$transaction(async (tx) => {
            // Create the lab result
            const result = await tx.labResult.create({
                data: {
                    tenantId: session.user.tenantId!,
                    labOrderId: id,
                    testId: order.testCode,
                    testName: order.testName,
                    patientId: order.patientId,
                    status: "completed",
                    interpretation: interpretation || null,
                    reportedBy,
                    reportedDate: new Date(),
                    criticalValues: criticalValues || false,
                    resultItems: {
                        create: results.map((item: any) => ({
                            parameter: item.parameter,
                            value: item.value,
                            unit: item.unit || null,
                            normalRange: item.normalRange || null,
                            flag: item.flag || "normal",
                        })),
                    },
                },
                include: {
                    resultItems: true,
                },
            })

            // Update order status to completed
            await tx.labOrder.update({
                where: { id },
                data: {
                    status: "completed",
                    resultDate: new Date(),
                },
            })

            return result
        })

        // Fetch updated order with all relations
        const updatedOrder = await db.labOrder.findUnique({
            where: { id },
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
                results: {
                    include: {
                        resultItems: true,
                    },
                },
            },
        })

        return NextResponse.json(updatedOrder)
    } catch (error) {
        console.error("Error updating results:", error)
        return NextResponse.json({ error: "Failed to update results" }, { status: 500 })
    }
}
