import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { UserScheduleService } from "@healthai/services"

// GET /api/schedules/users - List user schedules
export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const userId = searchParams.get("userId")
        const startDate = searchParams.get("startDate")
        const endDate = searchParams.get("endDate")

        const tenantId = session.user.tenantId

        let dateRange
        if (startDate && endDate) {
            dateRange = {
                start: new Date(startDate),
                end: new Date(endDate)
            }
        }

        const schedules = await UserScheduleService.getUserSchedules(
            tenantId,
            userId || undefined,
            dateRange
        )

        return NextResponse.json(schedules)
    } catch (error: any) {
        console.error("Error fetching user schedules:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// POST /api/schedules/users - Create user schedule
export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const body = await req.json()

        // Check if creating recurring schedule
        if (body.daysOfWeek && Array.isArray(body.daysOfWeek)) {
            const schedules = await UserScheduleService.createRecurringSchedule(tenantId, {
                userId: body.userId,
                scheduleType: body.scheduleType || 'regular',
                effectiveFrom: new Date(body.effectiveFrom),
                effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : undefined,
                daysOfWeek: body.daysOfWeek,
                startTime: body.startTime,
                endTime: body.endTime,
                breaks: body.breaks,
                serviceTypes: body.serviceTypes
            })

            return NextResponse.json(schedules)
        } else {
            const schedule = await UserScheduleService.createUserSchedule(tenantId, {
                userId: body.userId,
                scheduleType: body.scheduleType || 'regular',
                effectiveFrom: new Date(body.effectiveFrom),
                effectiveTo: body.effectiveTo ? new Date(body.effectiveTo) : undefined,
                dayOfWeek: body.dayOfWeek,
                startTime: body.startTime,
                endTime: body.endTime,
                breaks: body.breaks,
                serviceTypes: body.serviceTypes
            })

            return NextResponse.json(schedule)
        }
    } catch (error: any) {
        console.error("Error creating user schedule:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
