import { NextRequest } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; policyId: string }> }
) {
    try {
         const prisma = await getDbClient()
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id, policyId } = await params
        const body = await request.json()

        // Verify ownership
        const existingPolicy = await prisma.insurancePolicy.findFirst({
            where: {
                id: policyId,
                patientId: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existingPolicy) {
            return errorResponse('Insurance policy not found', 404, 'NOT_FOUND')
        }

        // Update Policy
        const updatedPolicy = await prisma.insurancePolicy.update({
            where: { id: policyId },
            data: {
                provider: body.provider,
                policyNumber: body.policyNumber,
                groupNumber: body.groupNumber,
                planName: body.planName,
                coverageType: body.coverageType,
                startDate: body.startDate ? new Date(body.startDate) : undefined,
                endDate: body.endDate ? new Date(body.endDate) : undefined,
                isPrimary: body.isPrimary,
                status: body.status,
            },
        })

        // If set to primary, unset others
        if (body.isPrimary) {
            await prisma.insurancePolicy.updateMany({
                where: {
                    patientId: id,
                    id: { not: policyId },
                },
                data: {
                    isPrimary: false,
                },
            })
        }

        return successResponse(updatedPolicy)
    } catch (error) {
        return handleApiError(error)
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string; policyId: string }> }
) {
    try {
         const prisma = await getDbClient()
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id, policyId } = await params

        // Verify ownership
        const existingPolicy = await prisma.insurancePolicy.findFirst({
            where: {
                id: policyId,
                patientId: id,
                tenantId: session.user.tenantId,
            },
        })

        if (!existingPolicy) {
            return errorResponse('Insurance policy not found', 404, 'NOT_FOUND')
        }

        await prisma.insurancePolicy.delete({
            where: { id: policyId },
        })

        return successResponse({ message: 'Insurance policy deleted successfully' })
    } catch (error) {
        return handleApiError(error)
    }
}
