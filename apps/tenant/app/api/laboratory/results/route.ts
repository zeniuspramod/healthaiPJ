import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/results - Get all lab results
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const patientId = searchParams.get("patientId")
        const criticalOnly = searchParams.get("criticalOnly") === "true"

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (status && status !== "all") {
            where.status = status
        }

        if (patientId) {
            where.patientId = patientId
        }

        if (criticalOnly) {
            where.criticalValues = true
        }

        const db = await getDbClient();
        const results = await db.labResult.findMany({
            where,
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
                resultItems: true,
            },
            orderBy: { resultDate: "desc" },
        })

        return NextResponse.json(results)
    } catch (error) {
        console.error("Error fetching lab results:", error)
        return NextResponse.json({ error: "Failed to fetch lab results" }, { status: 500 })
    }
})

// POST /api/laboratory/results - Submit test results
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { labOrderId, testId, testName, resultItems, interpretation } = body

        // Validate required fields
        if (!labOrderId || !testId || !testName || !resultItems || resultItems.length === 0) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        const db = await getDbClient()

        // Verify lab order exists
        const labOrder = await db.labOrder.findUnique({
            where: { id: labOrderId },
            include: {
                patient: true,
            },
        })

        if (!labOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        if (labOrder.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Check if any result items have critical flags
        const hasCriticalValues = resultItems.some(
            (item: any) => item.flag === "critical-low" || item.flag === "critical-high"
        )

        // Create lab result with result items
        const result = await db.labResult.create({
            data: {
                tenantId: session.user.tenantId,
                labOrderId,
                testId,
                testName,
                patientId: labOrder.patientId,
                resultDate: new Date(),
                status: "final",
                interpretation,
                criticalValues: hasCriticalValues,
                reportedBy: session.user.name,
                reportedDate: new Date(),
                resultItems: {
                    create: resultItems.map((item: any) => ({
                        parameter: item.parameter,
                        value: item.value,
                        unit: item.unit,
                        normalRange: item.normalRange,
                        flag: item.flag,
                        notes: item.notes,
                    })),
                },
            },
            include: {
                resultItems: true,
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

        // Update lab order status to completed
        await db.labOrder.update({
            where: { id: labOrderId },
            data: { status: "completed" },
        })

        return NextResponse.json(result, { status: 201 })
    } catch (error) {
        console.error("Error creating lab result:", error)
        return NextResponse.json({ error: "Failed to create lab result" }, { status: 500 })
    }
})
