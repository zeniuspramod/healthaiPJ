import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { PackageService } from "@healthai/services"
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
        const { code, name, category, description, mrp, individualPrice, discountPercent, testIds, isActive, isCorporate, b2bPrice } = body

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const packageService = new PackageService(db)

        const updatedPackage = await packageService.updatePackage(params.id, {
            code,
            name,
            category,
            description,
            mrp,
            individualPrice,
            discountPercent,
            isActive,
            isCorporate,
            b2bPrice,
            testIds,
        })

        return NextResponse.json(updatedPackage)
    } catch (error: any) {
        console.error("Error updating package:", error)
        return NextResponse.json(
            { error: error.message || "Failed to update package" },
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
        const packageService = new PackageService(db)

        await packageService.deletePackage(params.id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting package:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete package" },
            { status: 500 }
        )
    }
}
