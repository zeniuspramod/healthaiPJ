import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
    const { id: orderId } = await context.params
    const user = await getCurrentUser()

    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = user.tenantId
        const { db } = await getDiagnosticTenantContext(tenantId)

        const history = await db.imagingOrderHistory.findMany({
            where: { orderId },
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                status: true,
                previousStatus: true,
                changedBy: true,
                reason: true,
                createdAt: true
            }
        })

        return NextResponse.json(history)

    } catch (error: any) {
        console.error("Error fetching imaging history:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
