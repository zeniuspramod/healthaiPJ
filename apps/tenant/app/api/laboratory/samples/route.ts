import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/samples - Get all lab samples
export const GET = withLicense('laboratory', async (request: NextRequest) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const labOrderId = searchParams.get("labOrderId")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (status && status !== "all") {
            where.status = status
        }

        if (labOrderId) {
            where.labOrderId = labOrderId
        }

        const samples = await db.labSample.findMany({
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
            },
            orderBy: { collectionDate: "desc" },
        })

        return NextResponse.json(samples)
    } catch (error) {
        console.error("Error fetching lab samples:", error)
        return NextResponse.json({ error: "Failed to fetch lab samples" }, { status: 500 })
    }
})

// POST /api/laboratory/samples - Register sample collection
export const POST = withLicense('laboratory', async (request: NextRequest) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { labOrderId, sampleType, notes } = body

        // Validate required fields
        if (!labOrderId || !sampleType) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        // Verify lab order exists
        const labOrder = await db.labOrder.findUnique({
            where: { id: labOrderId },
        })

        if (!labOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        if (labOrder.tenantId !== session.user.tenantId) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        // Generate sample number
        const sampleCount = await db.labSample.count({
            where: { tenantId: session.user.tenantId },
        })
        const sampleNumber = `SMP-${new Date().getFullYear()}-${String(sampleCount + 1).padStart(6, "0")}`

        // Create sample
        const sample = await db.labSample.create({
            data: {
                tenantId: session.user.tenantId,
                labOrderId,
                sampleNumber,
                sampleType,
                collectionDate: new Date(),
                collectedBy: `${session.user.firstName} ${session.user.lastName}`,
                status: "collected",
                notes,
            },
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

        // Update lab order status to sample-collected
        await db.labOrder.update({
            where: { id: labOrderId },
            data: {
                status: "sample-collected",
                sampleCollectedBy: `${session.user.firstName} ${session.user.lastName}`,
                sampleCollectionDate: new Date(),
            },
        })

        return NextResponse.json(sample, { status: 201 })
    } catch (error) {
        console.error("Error creating lab sample:", error)
        return NextResponse.json({ error: "Failed to create lab sample" }, { status: 500 })
    }
})
