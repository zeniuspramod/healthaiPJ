import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

// GET /api/laboratory/imaging - Get all imaging orders
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const status = searchParams.get("status")
        const imagingType = searchParams.get("imagingType")
        const patientId = searchParams.get("patientId")

        const where: any = {
            tenantId: session.user.tenantId,
        }

        if (status && status !== "all") {
            where.status = status
        }

        if (imagingType && imagingType !== "all") {
            where.imagingType = imagingType
        }

        if (patientId) {
            where.patientId = patientId
        }

        const db = await getDbClient();
        const orders = await db.imagingOrder.findMany({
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
            },
            orderBy: { orderDate: "desc" },
        })

        return NextResponse.json(orders)
    } catch (error) {
        console.error("Error fetching imaging orders:", error)
        return NextResponse.json({ error: "Failed to fetch imaging orders" }, { status: 500 })
    }
}

// POST /api/laboratory/imaging - Create new imaging order
export async function POST(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Only doctors and admins can create imaging orders
        if (!["doctor", "admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden - Doctor access required" }, { status: 403 })
        }

        const body = await request.json()
        const { patientId, imagingType, bodyPart, priority, clinicalIndication, scheduledDate } = body

        const db = await getDbClient()

        // Validate required fields
        if (!patientId || !imagingType || !bodyPart || !clinicalIndication) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
        }

        // Generate order number
        const orderCount = await db.imagingOrder.count({
            where: { tenantId: session.user.tenantId },
        })
        const orderNumber = `IMG-${new Date().getFullYear()}-${String(orderCount + 1).padStart(6, "0")}`

        // Create imaging order
        const order = await db.imagingOrder.create({
            data: {
                tenantId: session.user.tenantId,
                orderNumber,
                patientId,
                doctorId: session.user.id,
                orderDate: new Date(),
                imagingType,
                bodyPart,
                status: scheduledDate ? "scheduled" : "ordered",
                priority: priority || "routine",
                clinicalIndication,
                scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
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
        console.error("Error creating imaging order:", error)
        return NextResponse.json({ error: "Failed to create imaging order" }, { status: 500 })
    }
}
