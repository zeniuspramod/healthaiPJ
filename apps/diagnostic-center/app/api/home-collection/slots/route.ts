
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { withRateLimit, RateLimitPresets } from "@healthai/services"
import { HomeCollectionService } from "@healthai/services"
import { getDiagnosticTenantContext } from "@healthai/database"

export const dynamic = 'force-dynamic'

async function handler(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user || !user.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        // Use getCurrentUser's tenantId. getDiagnosticTenantContext takes a tenantId argument.
        // And we don't strictly need getDiagnosticTenantContext here just to check auth, 
        // effectively getCurrentUser did that.
        // But HomeCollectionService needs tenantId.
        const tenantId = user.tenantId

        const { searchParams } = new URL(req.url)
        const date = searchParams.get("date")
        const pincode = searchParams.get("pincode")

        const slots = await HomeCollectionService.findSlots(tenantId, {
            date: date || undefined,
            areaCode: pincode || undefined
        })

        return NextResponse.json(slots)

    } catch (error) {
        console.error("Error fetching home collection slots:", error)
        return NextResponse.json(
            { error: "Failed to fetch home collection slots" },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(handler, RateLimitPresets.general)
