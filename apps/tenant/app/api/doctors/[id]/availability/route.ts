import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { id: doctorId } = await params

    // Get all future availabilities (leaves/holidays)
    const availabilities = await prisma.doctorAvailability.findMany({
      where: {
        doctorId,
        tenantId: session.user.tenantId,
        date: {
          gte: new Date()
        }
      },
      orderBy: {
        date: "asc"
      }
    })

    return NextResponse.json({ availabilities })
  } catch (error) {
    console.error("Error fetching doctor availability:", error)
    return NextResponse.json(
      { error: "Failed to fetch availability" },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { id: doctorId } = await params
    const body = await request.json()

    const { date, isAvailable, startTime, endTime, reason, notes } = body

    console.log("Creating availability with data:", {
      tenantId: session.user.tenantId,
      doctorId,
      date,
      isAvailable,
      startTime,
      endTime,
      reason,
      notes
    })

    // Check if availability already exists for this date
    const existing = await prisma.doctorAvailability.findFirst({
      where: {
        doctorId,
        date: new Date(date)
      }
    })

    if (existing) {
      return NextResponse.json(
        { error: "Availability already exists for this date" },
        { status: 400 }
      )
    }

    // Create new availability record
    const availability = await prisma.doctorAvailability.create({
      data: {
        tenantId: session.user.tenantId,
        doctorId,
        date: new Date(date),
        isAvailable: isAvailable ?? false,
        startTime: startTime || null,
        endTime: endTime || null,
        reason: reason || null,
        notes: notes || null
      }
    })

    // If marking as unavailable, block all slots for that date
    if (!isAvailable) {
      await prisma.appointmentSlot.updateMany({
        where: {
          doctorId,
          date: new Date(date),
          status: "available"
        },
        data: {
          status: "blocked"
        }
      })
    }

    return NextResponse.json({ availability })
  } catch (error) {
    console.error("Error creating doctor availability:", error)
    return NextResponse.json(
      { error: "Failed to create availability", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
