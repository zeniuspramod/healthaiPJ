
import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { PlatformBillingService } from "@healthai/services"

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user || session.user.role !== "super_admin") {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const country = searchParams.get('country') || undefined

        const stats = await PlatformBillingService.getRevenueStats(country)
        return NextResponse.json(stats)
    } catch (error) {
        console.error("[REVENUE_STATS_ERROR]", error)
        return new NextResponse("Internal Error", { status: 500 })
    }
}
