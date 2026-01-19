import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { CapacityService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const bulkCreateSchema = z.object({
    startDate: z.string().transform(str => new Date(str)),
    endDate: z.string().transform(str => new Date(str)),
    totalCapacity: z.number().int().min(1).max(100),
    serviceType: z.enum(['both', 'lab', 'imaging']),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(0).max(23),
    // Smart generation flags (optional, backward compatible)
    skipHolidays: z.boolean().optional().default(false),
    adjustForStaff: z.boolean().optional().default(false)
})

/**
 * POST /api/capacity/blocks/bulk
 * Bulk create capacity blocks for a date range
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

        const { startDate, endDate, totalCapacity, serviceType, startHour, endHour, skipHolidays, adjustForStaff } = validatedData

        // Fetch holidays if needed
        let holidays: any[] = []
        if (skipHolidays) {
            const { HolidayService } = await import('@healthai/services')
            holidays = await HolidayService.getHolidays(user.tenantId, {
                start: startDate,
                end: endDate
            })
        }

        // Generate capacity blocks for each day and hour
        const blocks = []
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

            // Calculate capacity for this date
            let capacityForDate = totalCapacity

            if (adjustForStaff) {
                const { UserScheduleService } = await import('@healthai/services')
                const schedules = await UserScheduleService.getActiveSchedulesForDate(
                    user.tenantId,
                    new Date(currentDate)
                )

                // Filter by service type if not 'both'
                let relevantSchedules = schedules
                if (serviceType !== 'both') {
                    relevantSchedules = schedules.filter(s =>
                        s.serviceTypes.length === 0 || s.serviceTypes.includes(serviceType)
                    )
                }

                const staffCount = relevantSchedules.length

                // Skip if no staff available
                if (staffCount === 0) {
                    skippedDays.push({
                        date: new Date(currentDate),
                        reason: 'no_staff'
                    })
                    currentDate.setDate(currentDate.getDate() + 1)
                    continue
                }

                // Adjust capacity: 5 units per staff member
                const staffBasedCapacity = staffCount * 5
                capacityForDate = Math.min(totalCapacity, staffBasedCapacity)
            }

            // Create blocks for configured hours
            for (let hour = startHour; hour <= endHour; hour++) {
                const hourBlock = `${hour.toString().padStart(2, '0')}:00-${(hour + 1).toString().padStart(2, '0')}:00`

                // Create for lab if serviceType is 'both' or 'lab'
                if (serviceType === 'both' || serviceType === 'lab') {
                    blocks.push({
                        serviceType: 'lab',
                        date: new Date(currentDate),
                        hourBlock,
                        totalCapacity: capacityForDate
                    })
                }

                // Create for imaging if serviceType is 'both' or 'imaging'
                if (serviceType === 'both' || serviceType === 'imaging') {
                    blocks.push({
                        serviceType: 'imaging',
                        date: new Date(currentDate),
                        hourBlock,
                        totalCapacity: capacityForDate
                    })
                }
            }

            // Move to next day
            currentDate.setDate(currentDate.getDate() + 1)
        }

        // Validate we have blocks to create
        if (blocks.length === 0) {
            return NextResponse.json({
                success: false,
                error: 'No capacity blocks to create',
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

        // Use CapacityService to create blocks
        await CapacityService.createCapacityBlocks(user.tenantId, blocks)

        // Calculate days processed
        const daysProcessed = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1

        return NextResponse.json({
            success: true,
            blocksCreated: blocks.length,
            daysProcessed,
            daysSkipped: skippedDays.length,
            skippedDays: skippedDays.map(d => ({
                date: d.date.toISOString().split('T')[0],
                reason: d.reason
            })),
            message: `Created ${blocks.length} capacity blocks` +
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

        console.error('Error creating capacity blocks:', error)
        return NextResponse.json(
            { error: 'Failed to create capacity blocks' },
            { status: 500 }
        )
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
