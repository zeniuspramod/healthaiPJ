import { NextRequest, NextResponse } from "next/server"
import { getDiagnosticTenantContext } from "@healthai/database/client-factory"
import { getCurrentUser } from "@/lib/auth"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

async function patchHandler(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Get current area
        const currentArea = await db.serviceableArea.findUnique({
            where: {
                id,
                tenantId: user.tenantId
            }
        })

        if (!currentArea) {
            return NextResponse.json(
                { error: "Serviceable area not found" },
                { status: 404 }
            )
        }

        // Toggle isActive
        const area = await db.serviceableArea.update({
            where: {
                id,
                tenantId: user.tenantId
            },
            data: {
                isActive: !currentArea.isActive
            }
        })

        return NextResponse.json(area)
    } catch (error) {
        console.error("Error toggling serviceable area:", error)
        return NextResponse.json(
            { error: "Failed to toggle serviceable area" },
            { status: 500 }
        )
    }
}

export const PATCH = withRateLimit(patchHandler, RateLimitPresets.userManagement)
