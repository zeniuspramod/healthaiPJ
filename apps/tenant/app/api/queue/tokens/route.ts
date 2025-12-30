import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { TokenService } from "@healthai/services"

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const tenantId = session.user.tenantId
        const { searchParams } = new URL(request.url)
        const series = searchParams.get('series') || undefined

        const tokenService = new TokenService(db, tenantId)
        const tokens = await tokenService.getActiveTokens(series)

        return NextResponse.json(tokens)
    } catch (error) {
        console.error("Error fetching tokens:", error)
        return NextResponse.json({ error: "Failed to fetch tokens" }, { status: 500 })
    }
}
