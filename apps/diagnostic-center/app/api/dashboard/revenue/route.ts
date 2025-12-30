import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // Get today's date range
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        // Calculate today's revenue from payments
        const payments = await db.payment.findMany({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: today,
                    lt: tomorrow
                }
            }
        })

        const todayRevenue = payments.reduce((sum, payment) => sum + payment.amount, 0)

        return NextResponse.json({
            today: todayRevenue
        })
    } catch (error: any) {
        console.error("Error fetching revenue:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
