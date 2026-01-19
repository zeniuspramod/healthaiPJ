import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import { DiscountService, withRateLimit, RateLimitPresets } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

async function putHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const { name, type, value, minOrderValue, applicableTests, validFrom, validTo, isActive, maxUsagePerPatient } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)
        const discountService = new DiscountService(db)

        const updatedDiscount = await discountService.updateDiscount(id, {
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

async function deleteHandler(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await context.params
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)
        const discountService = new DiscountService(db)

        await discountService.deleteDiscount(id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting discount:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete discount" },
            { status: 500 }
        )
    }
}

// Apply rate limiting: 100 requests per 15 minutes for general CRUD operations
export const PUT = withRateLimit(putHandler, RateLimitPresets.general)
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.general)
