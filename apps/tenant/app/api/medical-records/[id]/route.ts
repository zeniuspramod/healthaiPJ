import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const db = await getDbClient()
    const record = await db.medicalRecord.findFirst({
      where: {
        id,
        tenantId: session.user.tenantId,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!record) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORD_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json()

    const db = await getDbClient()
    // Verify record exists and belongs to tenant
    const existingRecord = await db.medicalRecord.findFirst({
      where: {
        id,
        tenantId: session.user.tenantId,
      },
    })

    if (!existingRecord) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    const {
      visitDate,
      chiefComplaint,
      symptoms,
      diagnosis,
      prescription,
      notes,
    } = body

    const record = await db.medicalRecord.update({
      where: { id },
      data: {
        ...(visitDate && { visitDate: new Date(visitDate) }),
        ...(chiefComplaint && { chiefComplaint }),
        ...(symptoms !== undefined && { symptoms }),
        ...(diagnosis && { diagnosis }),
        ...(prescription !== undefined && { prescription }),
        ...(notes && { notes }),
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORD_PATCH]", error)
    return NextResponse.json(
      { error: "Failed to update medical record" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const db = await getDbClient()
    // Verify record exists and belongs to tenant
    const existingRecord = await db.medicalRecord.findFirst({
      where: {
        id,
        tenantId: session.user.tenantId,
      },
    })

    if (!existingRecord) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    await db.medicalRecord.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[MEDICAL_RECORD_DELETE]", error)
    return NextResponse.json(
      { error: "Failed to delete medical record" },
      { status: 500 }
    )
  }
}
