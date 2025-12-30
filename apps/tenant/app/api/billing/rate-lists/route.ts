import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { RateListService } from "@healthai/services"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const rateListService = new RateListService(db, session.user.tenantId)
        const rateLists = await rateListService.getRateLists()

        return NextResponse.json(rateLists)
    } catch (error) {
        console.error("Error fetching rate lists:", error)
        return NextResponse.json({ error: "Failed to fetch rate lists" }, { status: 500 })
    }
}
