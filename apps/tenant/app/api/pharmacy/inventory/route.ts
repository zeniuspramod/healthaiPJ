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

    const { searchParams } = new URL(req.url)
    const medicationId = searchParams.get("medicationId")

    if (!medicationId) {
      return new NextResponse("Medication ID is required", { status: 400 })
    }

    // Use service to get stock movements
    const movements = await TenantPharmacyService.getStockMovements(session.user.tenantId, medicationId)

    return NextResponse.json(movements)
  } catch (error) {
    console.error("[INVENTORY_GET]", error)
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

    // Use service to create stock movement
    const movement = await TenantPharmacyService.createStockMovement(session.user.tenantId, body)

    return NextResponse.json(movement)
  } catch (error: any) {
    console.error("[INVENTORY_POST]", error)
    if (error.message?.includes("Missing required fields")) {
      return new NextResponse(error.message, { status: 400 })
    }
    if (error.message?.includes("not found")) {
      return new NextResponse(error.message, { status: 404 })
    }
    if (error.message?.includes("Insufficient stock")) {
      return new NextResponse(error.message, { status: 400 })
    }
    return new NextResponse("Internal Error", { status: 500 })
  }
})
