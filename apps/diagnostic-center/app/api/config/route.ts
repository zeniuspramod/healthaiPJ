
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

        const config = await db.tenantConfig.findUnique({
            where: { tenantId: session.user.tenantId },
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
