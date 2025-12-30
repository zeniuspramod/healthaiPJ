import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticClient } from "@healthai/database"

// Slot configuration storage (in production, this would be in database)
const slotConfigs = new Map<string, any>()

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const configs = Array.from(slotConfigs.values()).filter(
            c => c.tenantId === session.user.tenantId
        )

        return NextResponse.json(configs)
    } catch (error) {
        console.error("Error fetching slot configs:", error)
        return NextResponse.json(
            { error: "Failed to fetch configurations" },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()
        const config = {
            id: `${session.user.tenantId}-${body.serviceType}`,
            tenantId: session.user.tenantId,
            ...body,
        }

        slotConfigs.set(config.id, config)

        return NextResponse.json(config, { status: 201 })
    } catch (error) {
        console.error("Error creating slot config:", error)
        return NextResponse.json(
            { error: "Failed to create configuration" },
            { status: 500 }
        )
    }
}
