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
    const plan = await db.treatmentPlan.findFirst({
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

    if (!plan) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLAN_GET]", error)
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
    // Verify plan exists and belongs to tenant
    const existingPlan = await db.treatmentPlan.findFirst({
      where: {
        id,
        tenantId: session.user.tenantId,
      },
    })

    if (!existingPlan) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    const {
      diagnosis,
      goals,
      medications,
      procedures,
      followUp,
      startDate,
      endDate,
      status,
    } = body

    const plan = await db.treatmentPlan.update({
      where: { id },
      data: {
        ...(diagnosis && { diagnosis }),
        ...(goals !== undefined && { goals }),
        ...(medications !== undefined && { medications }),
        ...(procedures !== undefined && { procedures }),
        ...(followUp !== undefined && { followUp }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
        ...(status && { status }),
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

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLAN_PATCH]", error)
    return NextResponse.json(
      { error: "Failed to update treatment plan" },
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
    // Verify plan exists and belongs to tenant
    const existingPlan = await db.treatmentPlan.findFirst({
      where: {
        id,
        tenantId: session.user.tenantId,
      },
    })

    if (!existingPlan) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    await db.treatmentPlan.delete({
      where: { id },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[TREATMENT_PLAN_DELETE]", error)
    return NextResponse.json(
      { error: "Failed to delete treatment plan" },
      { status: 500 }
    )
  }
}
