import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantTreatmentPlanService } from "@/lib/services/tenant-treatment-plan-service"

export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const patientId = searchParams.get("patientId") || undefined
    const status = searchParams.get("status") || undefined
    const search = searchParams.get("search") || undefined
    const page = parseInt(searchParams.get("page") || "1")
    const pageSize = parseInt(searchParams.get("pageSize") || "10")

    const result = await TenantTreatmentPlanService.findMany(session.user.tenantId, {
      patientId,
      status,
      search,
      page,
      pageSize,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("[TREATMENT_PLANS_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const body = await req.json()
    const { patientId, doctorId, diagnosis, goals, medications, procedures, followUp, startDate, endDate, status } =
      body

    if (!patientId || !doctorId || !diagnosis || !startDate || !status) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const plan = await TenantTreatmentPlanService.create(session.user.tenantId, {
      patientId,
      doctorId,
      diagnosis,
      goals,
      medications,
      procedures,
      followUp,
      startDate: new Date(startDate),
      endDate: endDate ? new Date(endDate) : null,
      status,
    })

    return NextResponse.json(plan)
  } catch (error) {
    console.error("[TREATMENT_PLANS_POST]", error)
    return NextResponse.json({ error: "Failed to create treatment plan" }, { status: 500 })
  }
}
