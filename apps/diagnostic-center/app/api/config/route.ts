
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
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
    } catch (error: any) {
        console.error("Error fetching tenant config:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
