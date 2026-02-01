import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantPharmacyService } from "@/lib/services/tenant-pharmacy-service"

export const GET = withLicense("pharmacy", async (req: Request) => {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const orders = await TenantPharmacyService.getPendingPrescriptionOrders(session.user.tenantId)

    return NextResponse.json(orders)
  } catch (error) {
    console.error("[DISPENSE_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
})

export const POST = withLicense("pharmacy", async (req: Request) => {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const body = await req.json()
    const { orderId } = body

    if (!orderId) {
      return new NextResponse("Order ID is required", { status: 400 })
    }

    const result = await TenantPharmacyService.dispensePrescriptionOrder(
      session.user.tenantId,
      orderId,
      session.user.id
    )

    return NextResponse.json(result)
  } catch (error: any) {
    console.error("[DISPENSE_POST]", error)
    return new NextResponse(error.message || "Internal Error", { status: 500 })
  }
})
