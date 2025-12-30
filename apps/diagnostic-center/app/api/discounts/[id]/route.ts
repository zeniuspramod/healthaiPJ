import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { DiscountService } from "@healthai/services"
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
        const { name, type, value, minOrderValue, applicableTests, validFrom, validTo, isActive, maxUsagePerPatient } = body

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)
        const discountService = new DiscountService(db)

        const updatedDiscount = await discountService.updateDiscount(params.id, {
            name,
            type,
            value,
            minOrderValue,
            applicableTests,
            validFrom: validFrom ? new Date(validFrom) : undefined,
            validTo: validTo ? new Date(validTo) : undefined,
            isActive,
            maxUsagePerPatient,
        })

        return NextResponse.json(updatedDiscount)
    } catch (error: any) {
        console.error("Error updating discount:", error)
        return NextResponse.json(
            { error: error.message || "Failed to update discount" },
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
        const discountService = new DiscountService(db)

        await discountService.deleteDiscount(params.id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting discount:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete discount" },
            { status: 500 }
        )
    }
}
