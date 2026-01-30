import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slotId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { slotId } = await params
    const body = await request.json()
    const { status } = body

    // Check if slot exists and is not booked
    const slot = await prisma.appointmentSlot.findUnique({
      where: { id: slotId }
    })

    if (!slot) {
      return NextResponse.json(
        { error: "Slot not found" },
        { status: 404 }
      )
    }

    if (slot.status === "booked" && status !== "booked") {
      return NextResponse.json(
        { error: "Cannot modify booked slots" },
        { status: 400 }
      )
    }

    // Update slot status
    const updatedSlot = await prisma.appointmentSlot.update({
      where: { id: slotId },
      data: { status }
    })

    return NextResponse.json({ slot: updatedSlot })
  } catch (error) {
    console.error("Error updating slot:", error)
    return NextResponse.json(
      { error: "Failed to update slot" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ slotId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const prisma = await getDbClient()
    const { slotId } = await params

    // Check if slot is booked
    const slot = await prisma.appointmentSlot.findUnique({
      where: { id: slotId }
    })

    if (!slot) {
      return NextResponse.json(
        { error: "Slot not found" },
        { status: 404 }
      )
    }

    if (slot.status === "booked") {
      return NextResponse.json(
        { error: "Cannot delete booked slots" },
        { status: 400 }
      )
    }

    // Delete slot
    await prisma.appointmentSlot.delete({
      where: { id: slotId }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting slot:", error)
    return NextResponse.json(
      { error: "Failed to delete slot" },
      { status: 500 }
    )
  }
}
