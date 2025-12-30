import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const tests = await db.labTest.findMany({
            where: {
                tenantId: session.user.tenantId,
            },
            include: {
                equipment: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        })

        return NextResponse.json(tests)
    } catch (error) {
        console.error("Error fetching lab tests:", error)
        return NextResponse.json(
            { error: "Failed to fetch lab tests" },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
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

        if (!code || !name || !category) {
            return NextResponse.json(
                { error: "Code, name, and category are required" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const test = await db.labTest.create({
            data: {
                tenantId: session.user.tenantId,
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

        return NextResponse.json(test, { status: 201 })
    } catch (error: any) {
        console.error("Error creating lab test:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create lab test" },
            { status: 500 }
        )
    }
}
