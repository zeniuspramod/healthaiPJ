import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const startDate = searchParams.get("startDate") ? new Date(searchParams.get("startDate")!) : new Date(new Date().setHours(0, 0, 0, 0))
        const endDate = searchParams.get("endDate") ? new Date(searchParams.get("endDate")!) : new Date()

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const payments = await db.payment.findMany({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            include: {
                patient: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        const formattedPayments = payments.map(payment => ({
            id: payment.id,
            date: payment.createdAt,
            receiptNumber: `RCP-${payment.id.slice(-8).toUpperCase()}`,
            patientName: `${payment.patient?.firstName || ''} ${payment.patient?.lastName || ''}`.trim() || 'Unknown',
            amount: payment.paidAmount,
            method: payment.paymentMethod,
            status: payment.paymentStatus,
            transactionId: payment.upiTransactionId || payment.cardLast4,
        }))

        return NextResponse.json(formattedPayments)
    } catch (error) {
        console.error("Error fetching payment reconciliation:", error)
        return NextResponse.json(
            { error: "Failed to fetch payments" },
            { status: 500 }
        )
    }
}
