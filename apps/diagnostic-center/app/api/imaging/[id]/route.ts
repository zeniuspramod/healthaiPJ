import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

async function putHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params // ✅ Await params!

        const body = await request.json()
        const {
            code,
            name,
            category,
            subCategory,
            mrp,
            b2bPrice,
            duration,
            turnaroundTime,
            equipmentId,
            requiresFasting,
            requiresContrast,
            requiresConsent,
            radiationExposure,
            preparation,
            gstRate,
            hsnCode,
            isActive,
        } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const service = await db.imagingService.update({
            where: { id }, // ✅ Now id is defined!
            data: {
                code,
                name,
                category,
                subCategory: subCategory || null,
                mrp,
                b2bPrice: b2bPrice || null,
                duration: duration || 30,
                turnaroundTime: turnaroundTime || 24,
                // ✅ Use equipment relation instead of equipmentId
                ...(equipmentId ? {
                    equipment: { connect: { id: equipmentId } }
                } : {
                    equipment: { disconnect: true }
                }),
                requiresFasting: requiresFasting || false,
                requiresContrast: requiresContrast || false,
                requiresConsent: requiresConsent || false,
                radiationExposure: radiationExposure || null,
                preparation: preparation || null,
                gstRate: gstRate || 5,
                hsnCode: hsnCode || null,
                isActive: isActive ?? true,
            },
        })

        return NextResponse.json(service)
    } catch (error: any) {
        console.error("Error updating imaging service:", error)
        return NextResponse.json(
            { error: error.message || "Failed to update imaging service" },
            { status: 500 }
        )
    }
}

async function deleteHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params // ✅ Await params!

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        await db.imagingService.delete({
            where: { id }, // ✅ Now id is defined!
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting imaging service:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete imaging service" },
            { status: 500 }
        )
    }
}

export const PUT = withRateLimit(putHandler, RateLimitPresets.sensitive)
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.sensitive)
