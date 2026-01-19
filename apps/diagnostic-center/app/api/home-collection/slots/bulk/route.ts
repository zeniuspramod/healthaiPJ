import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { HomeCollectionService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const bulkCreateSchema = z.object({
    startDate: z.string().transform(str => new Date(str)),
    endDate: z.string().transform(str => new Date(str)),
    areaCode: z.string().min(1),
    areaName: z.string().min(1),
    maxCollections: z.number().int().min(1).max(20),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(0).max(23),
    skipHolidays: z.boolean().optional().default(false)
})

/**
 * POST /api/home-collection/slots/bulk
 * Bulk create home collection slots for a date range
 * 
 * PWA: Online-only operation
 * Rate Limit: 10 requests/minute
 */
async function postHandler(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const body = await req.json()
        const validatedData = bulkCreateSchema.parse(body)

        const { startDate, endDate, areaCode, areaName, maxCollections, startHour, endHour, skipHolidays } = validatedData

        // Fetch holidays if needed
        let holidays: any[] = []
        if (skipHolidays) {
            const { HolidayService } = await import('@healthai/services')
            holidays = await HolidayService.getHolidays(user.tenantId, {
                start: startDate,
                end: endDate
            })
        }

        // Generate home collection slots for each day
        // Home collection uses 2-hour time windows
        const slots = []
        const skippedDays: Array<{ date: Date, reason: string }> = []
        const currentDate = new Date(startDate)

        while (currentDate <= endDate) {
            // Check if this date is a holiday
            const isHoliday = holidays.some(h => {
                const holidayStart = new Date(h.startDate)
                const holidayEnd = new Date(h.endDate)
                holidayStart.setHours(0, 0, 0, 0)
                holidayEnd.setHours(23, 59, 59, 999)
                const checkDate = new Date(currentDate)
                checkDate.setHours(12, 0, 0, 0)
                return checkDate >= holidayStart && checkDate <= holidayEnd
            })

            if (isHoliday && skipHolidays) {
                skippedDays.push({
                    date: new Date(currentDate),
                    reason: 'holiday'
                })
                currentDate.setDate(currentDate.getDate() + 1)
                continue
            }

            // Create 2-hour time windows (home collection standard)
            for (let hour = startHour; hour < endHour; hour += 2) {
                const endWindowHour = Math.min(hour + 2, endHour)
                const timeWindow = `${hour.toString().padStart(2, '0')}:00-${endWindowHour.toString().padStart(2, '0')}:00`

                slots.push({
                    areaCode,
                    areaName,
                    date: new Date(currentDate),
                    timeWindow,
                    maxCollections
                })
            }

            // Move to next day
            currentDate.setDate(currentDate.getDate() + 1)
        }

        // Validate we have slots to create
        if (slots.length === 0) {
            return NextResponse.json({
                success: false,
                error: 'No home collection slots to create',
                message: skippedDays.length > 0
                    ? `All ${skippedDays.length} days were skipped. Reasons: ${skippedDays.map(d => d.reason).join(', ')}`
                    : 'No valid date range or hours specified',
                daysSkipped: skippedDays.length,
                skippedDays: skippedDays.map(d => ({
                    date: d.date.toISOString().split('T')[0],
                    reason: d.reason
                }))
            }, { status: 400 })
        }

        // Use HomeCollectionService to create slots
        await HomeCollectionService.createSlots(user.tenantId, slots)

        // Calculate days processed
        const daysProcessed = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

        return NextResponse.json({
            success: true,
            slotsCreated: slots.length,
            daysProcessed,
            daysSkipped: skippedDays.length,
            skippedDays: skippedDays.map(d => ({
                date: d.date.toISOString().split('T')[0],
                reason: d.reason
            })),
            message: `Created ${slots.length} home collection slots for ${areaName}` +
                (skippedDays.length > 0 ? `, skipped ${skippedDays.length} days` : '')
        }, {
            status: 201,
            headers: {
                'Cache-Control': 'no-store'
            }
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        console.error('Error creating home collection slots:', error)
        return NextResponse.json(
            { error: 'Failed to create home collection slots', message: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        )
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
