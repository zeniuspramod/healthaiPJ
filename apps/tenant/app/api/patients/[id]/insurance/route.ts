import { NextRequest } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'

export async function POST(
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

        // Create Insurance Policy
        const policy = await prisma.insurancePolicy.create({
            data: {
                tenantId: session.user.tenantId,
                patientId: id,
                provider: body.provider,
                policyNumber: body.policyNumber,
                groupNumber: body.groupNumber,
                planName: body.planName,
                coverageType: body.coverageType,
                startDate: body.startDate ? new Date(body.startDate) : undefined,
                endDate: body.endDate ? new Date(body.endDate) : undefined,
                isPrimary: body.isPrimary || false,
                status: body.status || 'active',
            },
        })

        // If this is primary, unset others
        if (body.isPrimary) {
            await prisma.insurancePolicy.updateMany({
                where: {
                    patientId: id,
                    id: { not: policy.id },
                },
                data: {
                    isPrimary: false,
                },
            })
        }

        return successResponse(policy)
    } catch (error) {
        return handleApiError(error)
    }
}
