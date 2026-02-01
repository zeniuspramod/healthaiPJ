import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantPharmacyService } from "@/lib/services/tenant-pharmacy-service"

export async function GET() {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const prescriptions = await TenantPharmacyService.getPrescriptionOrders(session.user.tenantId)

    return NextResponse.json(prescriptions)
  } catch (error) {
    console.error("Error fetching prescriptions:", error)
    return NextResponse.json({ error: "Failed to fetch prescriptions" }, { status: 500 })
  }
}
