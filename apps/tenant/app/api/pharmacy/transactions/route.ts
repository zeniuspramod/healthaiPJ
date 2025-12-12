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

        const transactions = await db.invoice.findMany({
            where: {
                tenantId: session.user.tenantId,
                items: {
                    some: {
                        description: {
                            contains: "Medication", // Simple filter for now
                        },
                    },
                },
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    }
                },
                items: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        })

        return NextResponse.json(transactions)
    } catch (error) {
        console.error("[TRANSACTIONS_GET]", error)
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
        const { patientId, items, totalAmount, paymentMethod } = body

        if (!patientId || !items || !totalAmount) {
            return new NextResponse("Missing required fields", { status: 400 })
        }

        // Create invoice and transaction
        const invoice = await db.invoice.create({
            data: {
                tenantId: session.user.tenantId,
                patientId,
                status: "paid",
                issueDate: new Date(),
                dueDate: new Date(),
                totalAmount: parseFloat(totalAmount),
                items: {
                    create: items.map((item: any) => ({
                        description: item.description,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        totalPrice: item.quantity * item.unitPrice,
                    })),
                },
            },
        })

        // Update stock for sold items (if not already dispensed via prescription)
        // Note: In a real system, we'd link this to inventory more tightly.
        // For now, we assume stock was adjusted via Dispensing or manually if OTC.

        return NextResponse.json(invoice)
    } catch (error) {
        console.error("[TRANSACTIONS_POST]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
})
