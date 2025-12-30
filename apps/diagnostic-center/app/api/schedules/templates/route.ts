import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { SlotTemplateService } from "@healthai/services"

// GET /api/schedules/templates - List slot templates
export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const serviceType = searchParams.get("serviceType")
        const isActive = searchParams.get("isActive")
        const isDefault = searchParams.get("isDefault")

        const tenantId = session.user.tenantId

        const filters: any = {}
        if (serviceType) filters.serviceType = serviceType
        if (isActive !== null) filters.isActive = isActive === 'true'
        if (isDefault !== null) filters.isDefault = isDefault === 'true'

        const templates = await SlotTemplateService.getTemplates(tenantId, filters)

        return NextResponse.json(templates)
    } catch (error: any) {
        console.error("Error fetching slot templates:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// POST /api/schedules/templates - Create slot template
export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const body = await req.json()

        const template = await SlotTemplateService.createTemplate(tenantId, {
            name: body.name,
            description: body.description,
            serviceType: body.serviceType,
            duration: body.duration,
            bufferTime: body.bufferTime,
            maxBookings: body.maxBookings,
            timeRanges: body.timeRanges,
            daysOfWeek: body.daysOfWeek,
            autoGenerate: body.autoGenerate,
            generateDaysAhead: body.generateDaysAhead,
            isDefault: body.isDefault
        })

        return NextResponse.json(template)
    } catch (error: any) {
        console.error("Error creating slot template:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
