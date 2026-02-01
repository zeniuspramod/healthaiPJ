import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantTreatmentPlanService } from "@/lib/services/tenant-treatment-plan-service"

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const plan = await TenantTreatmentPlanService.findById(session.user.tenantId, id)

    if (!plan) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLAN_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params
    const body = await req.json()

    const { diagnosis, goals, medications, procedures, followUp, startDate, endDate, status } = body

    const plan = await TenantTreatmentPlanService.update(session.user.tenantId, id, {
      ...(diagnosis && { diagnosis }),
      ...(goals !== undefined && { goals }),
      ...(medications !== undefined && { medications }),
      ...(procedures !== undefined && { procedures }),
      ...(followUp !== undefined && { followUp }),
      ...(startDate && { startDate: new Date(startDate) }),
      ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      ...(status && { status }),
    })

    if (!plan) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLAN_PATCH]", error)
    return NextResponse.json({ error: "Failed to update treatment plan" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const success = await TenantTreatmentPlanService.delete(session.user.tenantId, id)

    if (!success) {
      return new NextResponse("Treatment plan not found", { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[TREATMENT_PLAN_DELETE]", error)
    return NextResponse.json({ error: "Failed to delete treatment plan" }, { status: 500 })
  }
}
