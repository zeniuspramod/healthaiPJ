import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

async function getConfigHandler(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const config = await db.tenantConfig.findUnique({
            where: { tenantId: user.tenantId },
            select: {
                tenantName: true,
                timezone: true,
                currency: true,
                dateFormat: true
            }
        })

        if (!config) {
            // Fallback if config not found (should exist)
            return NextResponse.json({ tenantName: "Diagnostic Center" })
        }

        return NextResponse.json(config)
    } catch (error) {
        // Log error to monitoring service in production
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        return NextResponse.json({ error: 'Error fetching config', details: errorMessage }, { status: 500 })
    }
}

// Config is fetched often but shouldn't be spammed
export const GET = withRateLimit(getConfigHandler, RateLimitPresets.general)
