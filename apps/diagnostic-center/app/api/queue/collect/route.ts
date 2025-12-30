import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function POST(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { queueId, sampleDetails } = await req.json()

        if (!queueId) {
            return new NextResponse("Queue ID is required", { status: 400 })
        }

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // Update queue item status
        await db.queueItem.update({
            where: { id: queueId },
            data: {
                status: 'collected',
                collectedBy: session.user.id,
                collectedAt: new Date(),
                sampleDetails: sampleDetails ? JSON.stringify(sampleDetails) : null
            }
        })

        return NextResponse.json({
            success: true,
            message: 'Sample collected successfully'
        })
    } catch (error: any) {
        console.error("Error collecting sample:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
