import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

// GET /api/laboratory/orders - Get all lab orders
export const GET = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const patientId = searchParams.get("patientId")
        const search = searchParams.get("search")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (status && status !== "all") {
            where.status = status
        }

        if (patientId) {
            where.patientId = patientId
        }

        if (search) {
            where.OR = [
                { orderNumber: { contains: search, mode: "insensitive" } },
                {
                    patient: {
                        OR: [
                            { firstName: { contains: search, mode: "insensitive" } },
                            { lastName: { contains: search, mode: "insensitive" } },
                            { mrn: { contains: search, mode: "insensitive" } },
                        ],
                    },
                },
            ]
        }

        const db = await getDbClient();
        const orders = await db.labOrder.findMany({
            where,
            include: {
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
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

            },
            orderBy: { orderDate: "desc" },
        })

        return NextResponse.json(orders)
    } catch (error) {
        console.error("Error fetching lab orders:", error)
        return NextResponse.json({ error: "Failed to fetch lab orders" }, { status: 500 })
    }
})

// POST /api/laboratory/orders - Create new lab order
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Only doctors and admins can create lab orders
        if (!["doctor", "admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden - Doctor access required" }, { status: 403 })
        }

        const body = await request.json()
        const { patientId, tests, priority, clinicalNotes } = body

        // Validate required fields
        if (!patientId || !tests || tests.length === 0) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        const db = await getDbClient()

        // Generate order number
        const orderCount = await db.labOrder.count({
            where: { tenantId: session.user.tenantId },
        })
        const orderNumber = `LAB-${new Date().getFullYear()}-${String(orderCount + 1).padStart(6, "0")}`

        // Calculate expected completion date based on longest turnaround time
        const testDetails = await db.labTest.findMany({
            where: {
                id: { in: tests },
            },
        })

        const maxTurnaround = Math.max(...testDetails.map((t) => t.turnaround))
        const expectedCompletionDate = new Date()
        expectedCompletionDate.setHours(expectedCompletionDate.getHours() + maxTurnaround)

        // Create lab order
        const order = await db.labOrder.create({
            data: {
                tenantId: session.user.tenantId,
                orderNumber,
                patientId,
                doctorId: session.user.id,
                orderDate: new Date(),
                status: "ordered",
                priority: priority || "routine",
                clinicalNotes,
                expectedCompletionDate,
                testCode: testDetails.map(t => t.code).join(', '),
                testName: testDetails.map(t => t.name).join(', '),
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

        return NextResponse.json(order, { status: 201 })
    } catch (error) {
        console.error("Error creating lab order:", error)
        return NextResponse.json({ error: "Failed to create lab order" }, { status: 500 })
    }
})
