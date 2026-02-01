import { NextRequest, NextResponse } from "next/server"
import { updateReferralSchema } from "@/lib/validations/referral"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantReferralService } from "@/lib/services/tenant-referral-service"

export const GET = withLicense(
  "referrals",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    try {
      const { id } = await params
      const session = await auth()
      if (!session?.user?.tenantId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const referral = await TenantReferralService.findById(session.user.tenantId, id)

      if (!referral) {
        return NextResponse.json({ error: "Referral not found" }, { status: 404 })
      }

      return NextResponse.json(referral)
    } catch (error) {
      console.error("Error fetching referral:", error)
      return NextResponse.json({ error: "Failed to fetch referral" }, { status: 500 })
    }
  }
)

export const PUT = withLicense(
  "referrals",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    try {
      const { id } = await params
      const session = await auth()
      if (!session?.user?.tenantId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const body = await request.json()
      const validatedData = updateReferralSchema.parse(body)

      const referral = await TenantReferralService.update(session.user.tenantId, id, {
        ...validatedData,
        appointmentDate: validatedData.appointmentDate
          ? new Date(validatedData.appointmentDate)
          : validatedData.appointmentDate === null
            ? null
            : undefined,
      })

      if (!referral) {
        return NextResponse.json({ error: "Referral not found" }, { status: 404 })
      }

      return NextResponse.json(referral)
    } catch (error) {
      console.error("Error updating referral:", error)
      if (error instanceof Error && error.name === "ZodError") {
        return NextResponse.json({ error: "Invalid request data", details: error }, { status: 400 })
      }
      return NextResponse.json({ error: "Failed to update referral" }, { status: 500 })
    }
  }
)

export const DELETE = withLicense(
  "referrals",
  async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    try {
      const { id } = await params
      const session = await auth()
      if (!session?.user?.tenantId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
      }

      const success = await TenantReferralService.delete(session.user.tenantId, id)

      if (!success) {
        return NextResponse.json({ error: "Referral not found" }, { status: 404 })
      }

      return NextResponse.json({ message: "Referral deleted successfully" })
    } catch (error) {
      console.error("Error deleting referral:", error)
      return NextResponse.json({ error: "Failed to delete referral" }, { status: 500 })
    }
  }
)
