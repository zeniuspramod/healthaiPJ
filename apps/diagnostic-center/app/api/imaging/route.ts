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

        const services = await db.imagingService.findMany({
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

        return NextResponse.json(services)
    } catch (error) {
        console.error("Error fetching imaging services:", error)
        return NextResponse.json(
            { error: "Failed to fetch imaging services" },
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

        if (!code || !name || !category) {
            return NextResponse.json(
                { error: "Code, name, and category are required" },
                { status: 400 }
            )
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const service = await db.imagingService.create({
            data: {
                tenantId: session.user.tenantId,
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

        return NextResponse.json(service, { status: 201 })
    } catch (error: any) {
        console.error("Error creating imaging service:", error)
        return NextResponse.json(
            { error: error.message || "Failed to create imaging service" },
            { status: 500 }
        )
    }
}
