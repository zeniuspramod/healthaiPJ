import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { withLicense } from "@/lib/middleware/license-validation"

export const GET = withLicense('pharmacy', async (req: Request) => {
    try {
        const session = await auth()
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const medicationId = searchParams.get("medicationId")

        if (!medicationId) {
            return new NextResponse("Medication ID is required", { status: 400 })
        }

        const movements = await db.stockMovement.findMany({
            where: {
                tenantId: session.user.tenantId,
                medicationId,
            },
            orderBy: {
                createdAt: "desc",
            },
        })

        return NextResponse.json(movements)
    } catch (error) {
        console.error("[INVENTORY_GET]", error)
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
        const { medicationId, type, quantity, notes } = body

        if (!medicationId || !type || !quantity) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        const medication = await db.medication.findUnique({
            where: { id: medicationId },
        })

        if (!medication) {
            return new NextResponse("Medication not found", { status: 404 })
        }

        let newStock = medication.stockQuantity
        const qty = parseInt(quantity)

        if (type === "purchase" || type === "return") {
            newStock += qty
        } else if (type === "dispensed" || type === "expired" || type === "adjustment") {
            newStock -= qty
        }

        if (newStock < 0) {
            return new NextResponse("Insufficient stock", { status: 400 })
        }

        // Update medication stock and status
        let status = medication.status
        if (newStock === 0) {
            status = "out-of-stock"
        } else if (newStock <= medication.reorderLevel) {
            status = "low-stock"
        } else {
            status = "in-stock"
        }

        const result = await db.$transaction([
            db.medication.update({
                where: { id: medicationId },
                data: {
                    stockQuantity: newStock,
                    status,
                },
            }),
            db.stockMovement.create({
                data: {
                    tenantId: session.user.tenantId,
                    medicationId,
                    movementType: type,
                    quantity: qty,
                    previousStock: medication.stockQuantity,
                    newStock,
                    notes,
                },
            }),
        ])

        return NextResponse.json(result[1])
    } catch (error) {
        console.error("[INVENTORY_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
