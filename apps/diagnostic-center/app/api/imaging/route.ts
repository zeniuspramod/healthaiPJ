import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from '@/lib/auth'

import { getDiagnosticTenantContext } from "@healthai/database"
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { CreateImagingServiceSchema, validateRequest } from "@/lib/validation/schemas"

async function getHandler(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const services = await db.imagingService.findMany({
            where: {
                tenantId: user.tenantId,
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

async function postHandler(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        // Validate request body
        const validation = validateRequest(CreateImagingServiceSchema, body)
        if (!validation.success) {
            return NextResponse.json({ error: validation.error }, { status: 400 })
        }

        const data = validation.data
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const service = await db.imagingService.create({
            data: {
                tenantId: user.tenantId,
                ...data
            },
        })

        return NextResponse.json(service, { status: 201 })
    } catch (error) {
        console.error("Error creating imaging service:", error)
        return NextResponse.json(
            { error: "Failed to create imaging service" },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.common)
export const POST = withRateLimit(postHandler, RateLimitPresets.sensitive)

