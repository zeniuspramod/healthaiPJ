import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { ImagingOrderService } from "@healthai/services"

export async function GET() {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const queue = await ImagingOrderService.getActiveQueue(session.user.tenantId)

        return NextResponse.json({ queue })
    } catch (error: any) {
        console.error('Error fetching imaging queue:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
