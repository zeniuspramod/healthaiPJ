import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantMedicalRecordService } from "@/lib/services/tenant-medical-record-service"

export async function GET(req: Request) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const patientId = searchParams.get("patientId") || undefined
    const search = searchParams.get("search") || undefined
    const page = parseInt(searchParams.get("page") || "1")
    const pageSize = parseInt(searchParams.get("pageSize") || "10")

    const result = await TenantMedicalRecordService.findMany(session.user.tenantId, {
      patientId,
      search,
      page,
      pageSize,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("[MEDICAL_RECORDS_GET]", error)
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
    const { patientId, doctorId, visitDate, chiefComplaint, symptoms, diagnosis, prescription, notes } = body

    if (!patientId || !doctorId || !visitDate || !chiefComplaint || !diagnosis || !notes) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const record = await TenantMedicalRecordService.create(session.user.tenantId, {
      patientId,
      doctorId,
      visitDate: new Date(visitDate),
      chiefComplaint,
      symptoms,
      diagnosis,
      prescription,
      notes,
    })

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORDS_POST]", error)
    return NextResponse.json({ error: "Failed to create medical record" }, { status: 500 })
  }
}
