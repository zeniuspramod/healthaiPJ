import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { HolidayService } from "@healthai/services"

// GET /api/schedules/holidays - List holidays
export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const startDate = searchParams.get("startDate")
        const endDate = searchParams.get("endDate")
        const upcoming = searchParams.get("upcoming")

        const tenantId = session.user.tenantId

        if (upcoming) {
            const days = parseInt(upcoming) || 30
            const holidays = await HolidayService.getUpcomingHolidays(tenantId, days)
            return NextResponse.json(holidays)
        }

        let dateRange
        if (startDate && endDate) {
            dateRange = {
                start: new Date(startDate),
                end: new Date(endDate)
            }
        }

        const holidays = await HolidayService.getHolidays(tenantId, dateRange)

        return NextResponse.json(holidays)
    } catch (error: any) {
        console.error("Error fetching holidays:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

// POST /api/schedules/holidays - Create holiday
export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const tenantId = session.user.tenantId
        const body = await req.json()

        const holiday = await HolidayService.createHoliday(tenantId, {
            name: body.name,
            description: body.description,
            startDate: new Date(body.startDate),
            endDate: new Date(body.endDate),
            holidayType: body.holidayType,
            isRecurring: body.isRecurring,
            recurrencePattern: body.recurrencePattern,
            affectedServices: body.affectedServices || []
        })

        return NextResponse.json(holiday)
    } catch (error: any) {
        console.error("Error creating holiday:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
