import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

/**
 * PATCH /api/capacity/[id]/toggle
 * Toggle active status of capacity block
 */
async function patchHandler(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const body = await req.json()
        const { isActive } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Update block
        const updatedBlock = await db.capacityBlock.update({
            where: { id },
            data: { isActive }
        })

        return NextResponse.json(updatedBlock)
    } catch (error: any) {
        console.error("Error toggling capacity block:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export const PATCH = withRateLimit(patchHandler, RateLimitPresets.userManagement)
