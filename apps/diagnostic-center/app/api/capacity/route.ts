import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { withRateLimit, RateLimitPresets } from "@healthai/services"

/**
 * GET /api/capacity
 * List capacity blocks with pagination and filters
 */
async function getHandler(req: NextRequest) {
    const user = await getCurrentUser()
    if (!user || !user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { searchParams } = new URL(req.url)
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')
        const date = searchParams.get('date')
        const serviceType = searchParams.get('serviceType')
        const status = searchParams.get('status')

        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Build where clause
        const where: any = {
            tenantId: user.tenantId,
        }

        if (date) {
            const targetDate = new Date(date)
            const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0))
            const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999))
            where.date = {
                gte: startOfDay,
                lte: endOfDay
            }
        }

        if (serviceType && serviceType !== 'both') {
            where.serviceType = serviceType
        }

        if (status) {
            where.status = status
        }

        // Get total count
        const total = await db.capacityBlock.count({ where })

        // Get paginated blocks
        const blocks = await db.capacityBlock.findMany({
            where,
            orderBy: [
                { date: 'asc' },
                { hourBlock: 'asc' }
            ],
            skip: (page - 1) * pageSize,
            take: pageSize
        })

        return NextResponse.json({
            blocks,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize)
            }
        })
    } catch (error: any) {
        console.error("Error fetching capacity blocks:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
