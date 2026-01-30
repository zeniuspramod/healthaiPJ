import { NextRequest } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params
        const body = await request.json()
 const prisma = await getDbClient()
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

        // Upsert SDOH
        const sdoh = await prisma.socialDeterminant.upsert({
            where: {
                patientId: id,
            },
            create: {
                patientId: id,
                housingStatus: body.housingStatus,
                financialStability: body.financialStability,
                transportationAccess: body.transportationAccess,
                foodSecurity: body.foodSecurity,
                socialSupport: body.socialSupport,
                educationLevel: body.educationLevel,
            },
            update: {
                housingStatus: body.housingStatus,
                financialStability: body.financialStability,
                transportationAccess: body.transportationAccess,
                foodSecurity: body.foodSecurity,
                socialSupport: body.socialSupport,
                educationLevel: body.educationLevel,
            },
        })

        return successResponse(sdoh)
    } catch (error) {
        return handleApiError(error)
    }
}
