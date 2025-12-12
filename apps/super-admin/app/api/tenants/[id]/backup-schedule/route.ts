import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { prisma } from "@/lib/db"

// GET /api/super-admin/tenants/[id]/backup-schedule
export const GET = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const id = params.id

    const schedule = await prisma.databaseBackupSchedule.findUnique({
      where: { tenantId: id },
    })

    return NextResponse.json({ schedule })
  } catch (error) {
    console.error("Error fetching backup schedule:", error)
    return NextResponse.json(
      { error: "Failed to fetch backup schedule" },
      { status: 500 }
    )
  }
})

// POST /api/super-admin/tenants/[id]/backup-schedule
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const id = params.id

    const body = await request.json()
    const {
      frequency,
      time,
      dayOfWeek,
      dayOfMonth,
      incrementalEnabled,
      incrementalFrequency,
      location,
      retentionDays,
      isActive,
    } = body

    // Validate location
    if (!location || location.trim() === "") {
      return NextResponse.json(
        { error: "Backup location is required" },
        { status: 400 }
      )
    }

    // Calculate next backup time
    const nextBackupAt = calculateNextBackupTime(
      frequency,
      time,
      dayOfWeek,
      dayOfMonth
    )

    // Upsert backup schedule
    const schedule = await prisma.databaseBackupSchedule.upsert({
      where: { tenantId: id },
      create: {
        tenantId: id,
        frequency,
        time,
        dayOfWeek,
        dayOfMonth,
        incrementalEnabled,
        incrementalFrequency,
        location,
        retentionDays,
        isActive,
        nextBackupAt,
      },
      update: {
        frequency,
        time,
        dayOfWeek,
        dayOfMonth,
        incrementalEnabled,
        incrementalFrequency,
        location,
        retentionDays,
        isActive,
        nextBackupAt,
      },
    })

    return NextResponse.json({ schedule })
  } catch (error) {
    console.error("Error saving backup schedule:", error)
    return NextResponse.json(
      { error: "Failed to save backup schedule" },
      { status: 500 }
    )
  }
})

function calculateNextBackupTime(
  frequency: string,
  time: string,
  dayOfWeek?: number,
  dayOfMonth?: number
): Date {
  const now = new Date()
  const [hours, minutes] = time.split(":").map(Number)
  const next = new Date(now)
  next.setHours(hours, minutes, 0, 0)

  switch (frequency) {
    case "daily":
      // If time has passed today, schedule for tomorrow
      if (next <= now) {
        next.setDate(next.getDate() + 1)
      }
      break

    case "weekly":
      // Set to the specified day of week
      const currentDay = next.getDay()
      const targetDay = dayOfWeek ?? 0
      let daysUntilTarget = targetDay - currentDay
      if (daysUntilTarget < 0 || (daysUntilTarget === 0 && next <= now)) {
        daysUntilTarget += 7
      }
      next.setDate(next.getDate() + daysUntilTarget)
      break

    case "monthly":
      // Set to the specified day of month
      const targetDate = dayOfMonth ?? 1
      next.setDate(targetDate)
      // If date has passed this month, schedule for next month
      if (next <= now) {
        next.setMonth(next.getMonth() + 1)
      }
      break
  }

  return next
}
