import { NextRequest, NextResponse } from "next/server"
import { createReferralSchema } from "@/lib/validations/referral"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantReferralService } from "@/lib/services/tenant-referral-service"

export const GET = withLicense("referrals", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || undefined
    const patientId = searchParams.get("patientId") || undefined
    const priority = searchParams.get("priority") || undefined
    const search = searchParams.get("search") || undefined
    const page = parseInt(searchParams.get("page") || "1")
    const pageSize = parseInt(searchParams.get("pageSize") || "10")

    const result = await TenantReferralService.findMany(session.user.tenantId, {
      status,
      patientId,
      priority,
      search,
      page,
      pageSize,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("Error fetching referrals:", error)
    return NextResponse.json({ error: "Failed to fetch referrals" }, { status: 500 })
  }
})

export const POST = withLicense("referrals", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = createReferralSchema.parse(body)

    const referral = await TenantReferralService.create(session.user.tenantId, {
      patientId: validatedData.patientId,
      referringDoctorId: session.user.id,
      specialtyRequired: "General",
      reason: validatedData.reason,
      urgency: validatedData.priority,
      status: "pending",
      referralDate: new Date(),
      notes: validatedData.clinicalNotes,
      appointmentDate: validatedData.appointmentDate ? new Date(validatedData.appointmentDate) : undefined,
    })

    return NextResponse.json(referral, { status: 201 })
  } catch (error) {
    console.error("Error creating referral:", error)
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json({ error: "Invalid request data", details: error }, { status: 400 })
    }
    return NextResponse.json({ error: "Failed to create referral" }, { status: 500 })
  }
})
