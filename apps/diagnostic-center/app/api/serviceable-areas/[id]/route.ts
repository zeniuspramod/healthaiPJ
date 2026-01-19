import { NextRequest, NextResponse } from "next/server"
import { getDiagnosticTenantContext } from "@healthai/database/client-factory"
import { getCurrentUser } from "@/lib/auth"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

async function putHandler(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params
        const body = await req.json()
        const { areaName, city, state, homeCollectionFee } = body

        if (!areaName || !areaName.trim()) {
            return NextResponse.json(
                { error: "Area name is required" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const area = await db.serviceableArea.update({
            where: {
                id,
                tenantId: user.tenantId
            },
            data: {
                areaName: areaName.trim(),
                city: city?.trim() || null,
                state: state?.trim() || null,
                homeCollectionFee: homeCollectionFee || 100
            }
        })

        return NextResponse.json(area)
    } catch (error) {
        console.error("Error updating serviceable area:", error)
        return NextResponse.json(
            { error: "Failed to update serviceable area" },
            { status: 500 }
        )
    }
}

async function deleteHandler(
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

        await db.serviceableArea.delete({
            where: {
                id,
                tenantId: user.tenantId
            }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error deleting serviceable area:", error)
        return NextResponse.json(
            { error: "Failed to delete serviceable area" },
            { status: 500 }
        )
    }
}

export const PUT = withRateLimit(putHandler, RateLimitPresets.userManagement)
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.userManagement)
