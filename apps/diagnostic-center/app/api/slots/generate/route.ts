import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { SlotManagementService } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { serviceType, startDate, endDate } = body

        if (!serviceType || !startDate || !endDate) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const slotService = new SlotManagementService(db)

        const result = await slotService.generateSlots({
            tenantId: session.user.tenantId,
            serviceType,
            startDate: new Date(startDate),
            endDate: new Date(endDate),
        })

        return NextResponse.json({ success: true, count: result.count })
    } catch (error: any) {
        console.error("Error generating slots:", error)
        return NextResponse.json(
            { error: error.message || "Failed to generate slots" },
            { status: 500 }
        )
    }
}
