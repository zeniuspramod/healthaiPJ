import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function PUT(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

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

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const service = await db.imagingService.update({
            where: { id: params.id },
            data: {
                code,
                name,
                category,
                subCategory: subCategory || null,
                mrp,
                b2bPrice: b2bPrice || null,
                duration: duration || 30,
                turnaroundTime: turnaroundTime || 24,
                equipmentId: equipmentId || null,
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

export async function DELETE(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        await db.imagingService.delete({
            where: { id: params.id },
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
