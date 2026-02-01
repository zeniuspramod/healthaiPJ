import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { TenantLaboratoryService } from "@/lib/services/tenant-laboratory-service"

// POST /api/laboratory/orders/[id]/update-results - Update results and complete order
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { results, interpretation, reportedBy, criticalValues } = body

    // Validate required fields
    if (!results || !Array.isArray(results) || results.length === 0) {
      return NextResponse.json({ error: "Results are required" }, { status: 400 })
    }

    if (!reportedBy) {
      return NextResponse.json({ error: "Reported by is required" }, { status: 400 })
    }

    const updatedOrder = await TenantLaboratoryService.updateResults(
      session.user.tenantId!,
      id,
      results,
      reportedBy,
      interpretation,
      criticalValues
    )

    return NextResponse.json(updatedOrder)
  } catch (error: any) {
    console.error("Error updating results:", error)

    if (error.message === "Lab order not found") {
      return NextResponse.json({ error: error.message }, { status: 404 })
    }

    if (error.message?.startsWith("Cannot update results")) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ error: "Failed to update results" }, { status: 500 })
  }
}
