import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { withLicense } from "@/lib/middleware/license-validation"
import { CommissionService } from "@/lib/services/commission-service"
import * as z from "zod"

const createInvoiceSchema = z.object({
    patientId: z.string(),
    doctorId: z.string().optional(), // Internal doctor
    referringProviderId: z.string().optional(), // External doctor
    paymentMode: z.enum(['CASH', 'CARD', 'UPI', 'INSURANCE']).default('CASH'),
    items: z.array(z.object({
        id: z.string(), // testId or packageId
        type: z.enum(['TEST', 'PACKAGE']),
        name: z.string(),
        price: z.number(),
    })).min(1),
})

// POST /api/billing/invoices
export const POST = withLicense('laboratory', async (request: Request) => {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const validatedData = createInvoiceSchema.parse(body)
        const tenantId = session.user.tenantId

        // 1. Calculate Totals
        const subTotal = validatedData.items.reduce((sum, item) => sum + item.price, 0)
        const tax = 0 // Implement tax logic later

        const db = await getDbClient();
        const total = subTotal + tax

        // 2. Create Invoice
        const invoice = await db.invoice.create({
            data: {
                tenantId,
                patientId: validatedData.patientId,
                invoiceNumber: `INV-${Date.now()}`,
                totalAmount: total,
                paidAmount: total, // Walk-in is fully paid
                status: 'PAID',
                paymentMode: validatedData.paymentMode,
                invoiceDate: new Date(),
                dueDate: new Date(),
                items: validatedData.items // Store items as JSON as per schema
            }
        })

        // 3. Create Lab Order (Auto-create order from billing)
        // We'll group all tests into one order for now
        // Note: For packages, we should expand to individual tests or keep as package?
        // LabOrder typically links to specific tests.
        // For simplicity, we just create the order shell. Real app would explode items.

        await db.labOrder.create({
            data: {
                tenantId,
                patientId: validatedData.patientId,
                doctorId: validatedData.doctorId || session.user.id, // Fallback to current user if no doctor
                orderDate: new Date(),
                status: 'pending',
                priority: 'routine',
                orderNumber: `ORD-${Date.now()}`,
                testName: validatedData.items.map(i => i.name).join(", "),
                testCode: "MULTIPLE", // Placeholder
            }
        })

        // 4. Calculate Commissions (Async)
        if (validatedData.referringProviderId) {
            // Don't await to speed up response? No, ensure it works.
            await CommissionService.processOrderCommissions(
                tenantId,
                validatedData.referringProviderId,
                invoice.id,
                validatedData.items
            )
        }

        // 5. Generate Queue Token
        let queueToken = null
        try {
            // For diagnostic center, default to P (Pathology) series for now
            const { TokenService } = await import("@healthai/services")
            const tokenService = new TokenService(db, tenantId)
            queueToken = await tokenService.generateToken('P', validatedData.patientId, invoice.id)

            // Send Queue Alert
            const { PatientCommsService } = await import("@healthai/services")
            const patient = await db.patient.findUnique({
                where: { id: validatedData.patientId },
                select: { phone: true, firstName: true }
            })
            if (patient && queueToken) {
                PatientCommsService.sendQueueToken(tenantId, patient as any, queueToken as any).catch(console.error)
            }
        } catch (e) {
            console.error("Failed to generate token", e)
        }

        return NextResponse.json({ ...invoice, queueToken })

    } catch (error: any) {
        console.error("Error creating invoice:", error)
        if (error instanceof z.ZodError) {
            return NextResponse.json({ error: "Validation failed", details: (error as any).errors }, { status: 400 })
        }
        return NextResponse.json({ error: "Failed to create invoice" }, { status: 500 })
    }
})
