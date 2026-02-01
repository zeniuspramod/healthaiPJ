import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantLaboratoryService } from "@/lib/services/tenant-laboratory-service"

// GET /api/laboratory/results - Get all lab results
export const GET = withLicense("laboratory", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const patientId = searchParams.get("patientId")
    const criticalOnly = searchParams.get("criticalOnly") === "true"

    const results = await TenantLaboratoryService.findManyResults(session.user.tenantId!, {
      status: status || undefined,
      patientId: patientId || undefined,
      criticalOnly,
    })

    return NextResponse.json(results)
  } catch (error) {
    console.error("Error fetching lab results:", error)
    return NextResponse.json({ error: "Failed to fetch lab results" }, { status: 500 })
  }
})

// POST /api/laboratory/results - Submit test results
export const POST = withLicense("laboratory", async (request: Request) => {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { labOrderId, testId, testName, resultItems, interpretation } = body

    // Validate required fields
    if (!labOrderId || !testId || !testName || !resultItems || resultItems.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const result = await TenantLaboratoryService.createResult(session.user.tenantId!, {
      labOrderId,
      testId,
      testName,
      resultItems,
      interpretation,
      reportedBy: session.user.name || "Unknown",
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error("Error creating lab result:", error)

    if (error.message === "Lab order not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    return NextResponse.json({ error: "Failed to create lab result" }, { status: 500 })
  }
})
