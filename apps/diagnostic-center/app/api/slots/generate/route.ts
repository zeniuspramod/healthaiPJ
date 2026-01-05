import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import { SlotManagementService } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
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

        const { db } = await getDiagnosticTenantContext(user.tenantId)
        const slotService = new SlotManagementService(db)

        const result = await slotService.generateSlots({
            tenantId: user.tenantId,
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
