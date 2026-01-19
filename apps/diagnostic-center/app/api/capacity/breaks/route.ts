import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

/**
 * POST /api/capacity/breaks
 * Add break times to capacity blocks
 */
async function postHandler(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const { startDate, endDate, startTime, endTime, serviceTypes, reason } = body

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Find all matching blocks
        const blocks = await db.capacityBlock.findMany({
            where: {
                tenantId: user.tenantId,
                date: {
                    gte: new Date(startDate),
                    lte: new Date(endDate)
                },
                ...(serviceTypes && serviceTypes.length > 0 && {
                    serviceType: { in: serviceTypes }
                }),
                hourBlock: {
                    // Match blocks that fall within the break time range
                    // This is a simplified check - you may need more sophisticated logic
                    contains: startTime.substring(0, 2) // Match hour
                }
            }
        })

        // Update blocks to break status
        const updatePromises = blocks.map(block =>
            db.capacityBlock.update({
                where: { id: block.id },
                data: {
                    status: 'break',
                    blockReason: reason || 'Break time',
                    isActive: false
                }
            })
        )

        const updatedBlocks = await Promise.all(updatePromises)

        return NextResponse.json({
            updated: updatedBlocks.length,
            blocks: updatedBlocks
        })
    } catch (error: any) {
        console.error("Error adding break times:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement)
