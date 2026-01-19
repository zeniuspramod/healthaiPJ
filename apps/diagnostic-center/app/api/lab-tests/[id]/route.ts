import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import { getDiagnosticTenantContext } from "@healthai/database"

export async function PUT(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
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
            homeCollectionCharge,
            sampleType,
            sampleVolume,
            container,
            turnaroundTime,
            methodology,
            equipmentId,
            normalRangeMale,
            normalRangeFemale,
            normalRangeChild,
            unit,
            criticalValueMin,
            criticalValueMax,
            nablAccredited,
            capAccredited,
            ayushmanEligible,
            gstRate,
            hsnCode,
            requiresFasting,
            requiresConsent,
            instructions,
            isActive,
        } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const test = await db.labTest.update({
            where: { id }, // ✅ Now id is defined!
            data: {
                code,
                name,
                category,
                subCategory: subCategory || null,
                mrp,
                b2bPrice: b2bPrice || null,
                homeCollectionCharge: homeCollectionCharge || 0,
                sampleType,
                sampleVolume: sampleVolume || null,
                container: container || null,
                turnaroundTime: turnaroundTime || 24,
                methodology: methodology || null,
                equipmentId: equipmentId || null,
                normalRangeMale: normalRangeMale || null,
                normalRangeFemale: normalRangeFemale || null,
                normalRangeChild: normalRangeChild || null,
                unit: unit || null,
                criticalValueMin: criticalValueMin || null,
                criticalValueMax: criticalValueMax || null,
                nablAccredited: nablAccredited || false,
                capAccredited: capAccredited || false,
                ayushmanEligible: ayushmanEligible || false,
                gstRate: gstRate || 5,
                hsnCode: hsnCode || null,
                requiresFasting: requiresFasting || false,
                requiresConsent: requiresConsent || false,
                instructions: instructions || null,
                isActive: isActive ?? true,
            },
        })

        return NextResponse.json(test)
    } catch (error: any) {
        console.error("Error updating lab test:", error)
        return NextResponse.json(
            { error: error.message || "Failed to update lab test" },
            { status: 500 }
        )
    }
}

export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await context.params // ✅ Await params!

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        await db.labTest.delete({
            where: { id }, // ✅ Now id is defined!
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting lab test:", error)
        return NextResponse.json(
            { error: error.message || "Failed to delete lab test" },
            { status: 500 }
        )
    }
}
