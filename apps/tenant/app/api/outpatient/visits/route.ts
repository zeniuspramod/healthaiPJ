import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantOutpatientVisitService } from "@/lib/services/tenant-outpatient-visit-service"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const patientId = searchParams.get("patientId") || undefined
    const doctorId = searchParams.get("doctorId") || undefined
    const status = searchParams.get("status") || undefined
    const search = searchParams.get("search") || undefined
    const page = parseInt(searchParams.get("page") || "1")
    const pageSize = parseInt(searchParams.get("pageSize") || "10")

    const result = await TenantOutpatientVisitService.findMany(session.user.tenantId, {
      patientId,
      doctorId,
      status,
      search,
      page,
      pageSize,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching outpatient visits:", error)
    return NextResponse.json({ error: "Failed to fetch outpatient visits" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await req.json()
    const {
      patientId,
      doctorId,
      visitDate,
      visitType = "consultation",
      queueNumber = 0,
      checkInTime,
      chiefComplaint,
      symptoms,
      diagnosis,
      prescription,
      notes,
      status,
      consultationStartTime,
      consultationEndTime,
      consultationFee,
      paymentMethod,
    } = body

    if (!patientId || !doctorId || !visitDate || !chiefComplaint) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const visit = await TenantOutpatientVisitService.create(session.user.tenantId, {
      patientId,
      doctorId,
      visitDate: new Date(visitDate),
      visitType,
      queueNumber,
      checkInTime: checkInTime ? new Date(checkInTime) : new Date(),
      chiefComplaint,
      symptoms,
      diagnosis,
      prescription,
      notes,
      status,
      consultationStartTime: consultationStartTime ? new Date(consultationStartTime) : undefined,
      consultationEndTime: consultationEndTime ? new Date(consultationEndTime) : undefined,
      consultationFee,
      paymentMethod,
    })

    return NextResponse.json(visit, { status: 201 })
  } catch (error) {
    console.error("Error creating outpatient visit:", error)
    return NextResponse.json({ error: "Failed to create outpatient visit" }, { status: 500 })
  }
}
