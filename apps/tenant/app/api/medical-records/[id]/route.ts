import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantMedicalRecordService } from "@/lib/services/tenant-medical-record-service"

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const record = await TenantMedicalRecordService.findById(session.user.tenantId, id)

    if (!record) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORD_GET]", error)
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

    const { visitDate, chiefComplaint, symptoms, diagnosis, prescription, notes } = body

    const record = await TenantMedicalRecordService.update(session.user.tenantId, id, {
      ...(visitDate && { visitDate: new Date(visitDate) }),
      ...(chiefComplaint && { chiefComplaint }),
      ...(symptoms !== undefined && { symptoms }),
      ...(diagnosis && { diagnosis }),
      ...(prescription !== undefined && { prescription }),
      ...(notes && { notes }),
    })

    if (!record) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    return NextResponse.json(record)
  } catch (error) {
    console.error("[MEDICAL_RECORD_PATCH]", error)
    return NextResponse.json({ error: "Failed to update medical record" }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const { id } = await context.params

    const success = await TenantMedicalRecordService.delete(session.user.tenantId, id)

    if (!success) {
      return new NextResponse("Medical record not found", { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[MEDICAL_RECORD_DELETE]", error)
    return NextResponse.json({ error: "Failed to delete medical record" }, { status: 500 })
  }
}
