import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { SlotTemplateService } from "@healthai/services"

// PUT /api/schedules/templates/[id] - Update slot template
export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId
        const body = await req.json()

        const template = await SlotTemplateService.updateTemplate(tenantId, id, {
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
            isActive: body.isActive,
            isDefault: body.isDefault
        })

        return NextResponse.json(template)
    } catch (error: any) {
        console.error("Error updating slot template:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// DELETE /api/schedules/templates/[id] - Delete slot template
export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { id } = await params
        const tenantId = session.user.tenantId
        const templateId = id

        await SlotTemplateService.deleteTemplate(tenantId, templateId)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error("Error deleting slot template:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
