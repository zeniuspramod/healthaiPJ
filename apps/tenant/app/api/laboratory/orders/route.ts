import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantLaboratoryService } from "@/lib/services/tenant-laboratory-service"

// GET /api/laboratory/orders - Get all lab orders
export const GET = withLicense("laboratory", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const patientId = searchParams.get("patientId")
    const search = searchParams.get("search")
    const page = parseInt(searchParams.get("page") || "1", 10)
    const limit = parseInt(searchParams.get("limit") || "10", 10)

    // Use service to get lab orders
    const result = await TenantLaboratoryService.findManyOrders(session.user.tenantId, {
      status: status || undefined,
      patientId: patientId || undefined,
      search: search || undefined,
      page,
      limit,
    })

    return NextResponse.json({
      data: result.orders,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    })
  } catch (error) {
    console.error("Error fetching lab orders:", error)
    return NextResponse.json({ error: "Failed to fetch lab orders" }, { status: 500 })
  }
})

// POST /api/laboratory/orders - Create new lab order
export const POST = withLicense("laboratory", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Only doctors and admins can create lab orders
    if (!["doctor", "admin", "super_admin"].includes(session.user.role)) {
      return NextResponse.json({ error: "Forbidden - Doctor access required" }, { status: 403 })
    }

    const body = await request.json()

    // Use service to create lab order
    const order = await TenantLaboratoryService.createOrder(session.user.tenantId, body, session.user.id)

    return NextResponse.json(order, { status: 201 })
  } catch (error: any) {
    console.error("Error creating lab order:", error)
    if (error.message?.includes("Missing required fields")) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    return NextResponse.json({ error: "Failed to create lab order" }, { status: 500 })
  }
})
