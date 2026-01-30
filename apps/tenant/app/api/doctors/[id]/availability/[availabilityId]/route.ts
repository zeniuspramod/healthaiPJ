import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; availabilityId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { id: doctorId, availabilityId } = await params

    // Get the availability record to check the date
    const availability = await prisma.doctorAvailability.findUnique({
      where: { id: availabilityId }
    })

    if (!availability) {
      return NextResponse.json(
        { error: "Availability not found" },
        { status: 404 }
      )
    }

    // Delete the availability record
    await prisma.doctorAvailability.delete({
      where: { id: availabilityId }
    })

    // Unblock slots for that date if they were blocked
    await prisma.appointmentSlot.updateMany({
      where: {
        doctorId,
        date: availability.date,
        status: "blocked"
      },
      data: {
        status: "available"
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting doctor availability:", error)
    return NextResponse.json(
      { error: "Failed to delete availability" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; availabilityId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { availabilityId } = await params
    const body = await request.json()

    const { isAvailable, startTime, endTime, reason, notes } = body

    // Update the availability record
    const availability = await prisma.doctorAvailability.update({
      where: { id: availabilityId },
      data: {
        isAvailable,
        startTime,
        endTime,
        reason,
        notes
      }
    })

    return NextResponse.json({ availability })
  } catch (error) {
    console.error("Error updating doctor availability:", error)
    return NextResponse.json(
      { error: "Failed to update availability" },
      { status: 500 }
    )
  }
}
