import { NextRequest } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const prisma = await getDbClient()
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params
        const { searchParams } = new URL(request.url)
        const startDate = searchParams.get('startDate')
        const endDate = searchParams.get('endDate')

        // Verify patient existence and access
        const patient = await prisma.patient.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (!patient) {
            return errorResponse('Patient not found', 404, 'NOT_FOUND')
        }

        // Build where clause
        const where: any = {
            patientId: id,
            tenantId: session.user.tenantId,
        }

        if (startDate || endDate) {
            where.recordedAt = {}
            if (startDate) where.recordedAt.gte = new Date(startDate)
            if (endDate) where.recordedAt.lte = new Date(endDate)
        }

        // Fetch lifestyle history
        const history = await prisma.lifestyleHistory.findMany({
            where,
            orderBy: {
                recordedAt: 'desc',
            },
            take: 50, // Limit to last 50 entries
        })

        return successResponse(history)
    } catch (error) {
        return handleApiError(error)
    }
}
