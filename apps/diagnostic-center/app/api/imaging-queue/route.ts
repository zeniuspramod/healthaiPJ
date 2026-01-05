import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { ImagingOrderService } from "@healthai/services"

export async function GET() {
    const user = await getCurrentUser()
    if ( !user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const queue = await ImagingOrderService.getActiveQueue(user.tenantId)

        return NextResponse.json({ queue })
    } catch (error: any) {
        console.error('Error fetching imaging queue:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
