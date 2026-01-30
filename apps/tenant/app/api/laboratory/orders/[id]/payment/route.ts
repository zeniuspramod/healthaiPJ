/**
 * Lab Order Payment API
 * POST /api/laboratory/orders/[id]/payment
 * 
 * Process payment for a lab order
 */

import { NextRequest, NextResponse } from "next/server"
import { getDbClient } from "@/lib/db-client"
import { auth } from "@/auth"

export async function POST(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const orderId = params.id
        const body = await request.json()
        const {
            method,
            provider,
            transactionId,
            gatewayPaymentId,
            gatewayOrderId,
            amount,
            status = "pending",
            metadata,
        } = body

        const prisma = await getDbClient()

        // Validate the lab order exists
        const labOrder = await prisma.labOrder.findUnique({
            where: { id: orderId },
            include: {
                patient: {
                    select: { id: true, firstName: true, lastName: true, email: true, phone: true },
                },
            },
        })

        if (!labOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        // Create or get an invoice for this lab order
        let invoice = await prisma.invoice.findFirst({
            where: {
                patientId: labOrder.patientId,
                notes: labOrder.orderNumber ? { contains: labOrder.orderNumber } : undefined,
            },
        })

        if (!invoice) {
            // Create a new invoice
            const invoiceNumber = `INV-LAB-${labOrder.orderNumber}`

            invoice = await prisma.invoice.create({
                data: {
                    tenantId: labOrder.tenantId,
                    patientId: labOrder.patientId,
                    invoiceNumber,
                    invoiceDate: new Date(),
                    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
                    status: "pending",
                    totalAmount: amount || 0, // Use provided amount or 0
                    paidAmount: 0,
                    items: [{
                        description: labOrder.testName,
                        category: "lab-test",
                        quantity: 1,
                        unitPrice: amount || 0,
                        total: amount || 0,
                    }],
                    notes: `Lab Order: ${labOrder.orderNumber}`,
                },
            })
        }

        // Create payment record
        const payment = await prisma.payment.create({
            data: {
                tenantId: labOrder.tenantId,
                invoiceId: invoice.id,
                patientId: labOrder.patientId,
                amount: amount || invoice.totalAmount,
                method: method || "cash",
                status: status,
                transactionId: transactionId || `TXN-${Date.now()}`,
                paymentDate: new Date(),
                notes: JSON.stringify({
                    provider,
                    gatewayPaymentId,
                    gatewayOrderId,
                    labOrderId: orderId,
                    labOrderNumber: labOrder.orderNumber,
                    ...metadata,
                }),
            },
        })

        // Update invoice if payment is completed
        if (status === "completed") {
            const newPaidAmount = invoice.paidAmount + (amount || invoice.totalAmount)

            await prisma.invoice.update({
                where: { id: invoice.id },
                data: {
                    paidAmount: newPaidAmount,
                    status: newPaidAmount >= invoice.totalAmount ? "paid" : "partially-paid",
                },
            })
        }

        return NextResponse.json({
            success: true,
            payment: {
                id: payment.id,
                transactionId: payment.transactionId,
                amount: payment.amount,
                method: payment.method,
                status: payment.status,
                invoiceId: invoice.id,
                invoiceNumber: invoice.invoiceNumber,
            },
        })
    } catch (error) {
        console.error("Payment processing error:", error)
        return NextResponse.json(
            { error: "Failed to process payment" },
            { status: 500 }
        )
    }
}

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ id: string }> }
) {
    const params = await props.params
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const orderId = params.id
        const prisma = await getDbClient()

        // Get lab order with payment information
        const labOrder = await prisma.labOrder.findUnique({
            where: { id: orderId },
        })

        if (!labOrder) {
            return NextResponse.json({ error: "Lab order not found" }, { status: 404 })
        }

        // Find associated invoice and payments
        const invoice = await prisma.invoice.findFirst({
            where: {
                patientId: labOrder.patientId,
                notes: labOrder.orderNumber ? { contains: labOrder.orderNumber } : undefined,
            },
            include: {
                payments: {
                    orderBy: { paymentDate: "desc" },
                },
            },
        })

        return NextResponse.json({
            labOrder: {
                id: labOrder.id,
                orderNumber: labOrder.orderNumber,
                testName: labOrder.testName,
            },
            invoice: invoice
                ? {
                    id: invoice.id,
                    invoiceNumber: invoice.invoiceNumber,
                    status: invoice.status,
                    totalAmount: invoice.totalAmount,
                    paidAmount: invoice.paidAmount,
                    amountDue: invoice.totalAmount - invoice.paidAmount,
                }
                : null,
            payments:
                invoice?.payments.map((p: any) => ({
                    id: p.id,
                    transactionId: p.transactionId,
                    amount: p.amount,
                    method: p.method,
                    status: p.status,
                    paymentDate: p.paymentDate,
                })) || [],
            isPaid: invoice?.status === "paid",
            paymentRequired: !invoice || invoice.paidAmount < invoice.totalAmount,
        })
    } catch (error) {
        console.error("Error fetching payment status:", error)
        return NextResponse.json(
            { error: "Failed to fetch payment status" },
            { status: 500 }
        )
    }
}