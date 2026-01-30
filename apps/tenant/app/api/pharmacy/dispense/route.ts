import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('pharmacy', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const db = await getDbClient();
        // Fetch pending prescription orders
        const orders = await db.prescriptionOrder.findMany({
            where: {
                tenantId: session.user.tenantId,
                status: "pending",
            },
            include: {
                medication: true,
                patient: true,
                doctor: {
                    select: {
                        firstName: true,
                        lastName: true,
                    }
                }
            },
            orderBy: {
                createdAt: "asc",
            },
        })

        return NextResponse.json(orders)
    } catch (error) {
        console.error("[DISPENSE_GET]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})

export const POST = withLicense('pharmacy', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const { orderId } = body

        if (!orderId) {
            return new NextResponse("Order ID is required", { status: 400 })
        }

        const db = await getDbClient();

        const order = await db.prescriptionOrder.findUnique({
            where: { id: orderId },
            include: { medication: true },
        })

        if (!order) {
            return new NextResponse("Order not found", { status: 404 })
        }

        if (order.status !== "pending") {
            return new NextResponse("Order already processed", { status: 400 })
        }

        if (!order.medication || !order.medicationId) {
            return new NextResponse("Medication not found", { status: 400 })
        }

        // Check stock
        if (order.medication.stock < order.quantity) {
            return new NextResponse("Insufficient stock", { status: 400 })
        }

        // Process dispensing in a transaction
        await db.$transaction([
            // Update order status
            db.prescriptionOrder.update({
                where: { id: orderId },
                data: {
                    status: "dispensed",
                    dispensedDate: new Date(),
                    dispensedBy: session.user.id,
                },
            }),
            // Update medication stock
            db.medication.update({
                where: { id: order.medicationId! },
                data: {
                    stock: { decrement: order.quantity },
                },
            }),
            // Log stock movement
            db.stockMovement.create({
                data: {
                    tenantId: session.user.tenantId,
                    medicationId: order.medicationId!,
                    movementType: "dispensed",
                    quantity: order.quantity,
                    previousStock: order.medication.stock,
                    newStock: order.medication.stock - order.quantity,
                    notes: `Dispensed for Order #${order.id.slice(-6)}`,
                },
            }),
        ])

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("[DISPENSE_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
