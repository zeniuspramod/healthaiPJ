import { NextRequest } from 'next/server'
import prisma from '@/lib/db'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { updatePatientSchema } from '@/lib/validations/patient'
import { auth } from '@/auth'

/**
 * GET /api/patients/[id]
 * Get a single patient by ID
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params

        const patient = await prisma.patient.findFirst({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            include: {
                appointments: {
                    take: 10,
                    orderBy: { appointmentDate: 'desc' },
                },
                medicalRecords: {
                    take: 20,
                    orderBy: { visitDate: 'desc' },
                },
                treatmentPlans: {
                    where: { status: 'active' },
                },
                invoices: {
                    take: 5,
                    orderBy: { invoiceDate: 'desc' },
                },
                prescriptionOrders: {
                    take: 10,
                    orderBy: { prescribedDate: 'desc' },
                },
                labOrders: {
                    take: 10,
                    orderBy: { orderDate: 'desc' },
                },
                consents: {
                    orderBy: { grantedDate: 'desc' }
                },
                documents: {
                    orderBy: { uploadDate: 'desc' }
                },
                symptomLogs: {
                    take: 20,
                    orderBy: { onset: 'desc' }
                },
                surveyResponses: {
                    take: 5,
                    orderBy: { submittedAt: 'desc' }
                },
                conditions: {
                    where: { status: 'active' }
                },
                insurancePolicies: {
                    where: { status: 'active' }
                },
                lifestyle: true,
                socialDeterminants: true,
                mentalHealthAssessments: {
                    take: 5,
                    orderBy: { assessmentDate: 'desc' }
                },
                careGaps: {
                    where: { status: 'open' }
                },
                journeyStages: {
                    orderBy: { startDate: 'desc' }
                },
                reminders: {
                    where: { status: 'pending' }
                },
                vitalSigns: {
                    orderBy: { recordedAt: 'desc' },
                    take: 20
                },
                aiInsights: {
                    take: 5,
                    orderBy: { generatedAt: 'desc' }
                }
            },
        })

        if (!patient) {
            return errorResponse('Patient not found', 404, 'NOT_FOUND')
        }

        return successResponse(patient)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * PUT /api/patients/[id]
 * Update a patient
 */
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
        const validatedData = updatePatientSchema.parse(body)

        const patient = await prisma.patient.updateMany({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            data: {
                ...validatedData,
                ...(validatedData.dateOfBirth && {
                    dateOfBirth: new Date(validatedData.dateOfBirth),
                }),
            },
        })

        if (patient.count === 0) {
            return errorResponse('Patient not found', 404, 'NOT_FOUND')
        }

        const updatedPatient = await prisma.patient.findUnique({
            where: { id },
        })

        return successResponse(updatedPatient)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * PATCH /api/patients/[id]
 * Partially update a patient (for Family History, Communication Preferences, etc.)
 */
export async function PATCH(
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

        // Update patient with partial data
        const patient = await prisma.patient.updateMany({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
            data: body,
        })

        if (patient.count === 0) {
            return errorResponse('Patient not found', 404, 'NOT_FOUND')
        }

        const updatedPatient = await prisma.patient.findUnique({
            where: { id },
        })

        return successResponse(updatedPatient)
    } catch (error) {
        return handleApiError(error)
    }
}

/**
 * DELETE /api/patients/[id]
 * Delete a patient
 */
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const { id } = await params

        const deleted = await prisma.patient.deleteMany({
            where: {
                id,
                tenantId: session.user.tenantId,
            },
        })

        if (deleted.count === 0) {
            return errorResponse('Patient not found', 404, 'NOT_FOUND')
        }

        return successResponse({ message: 'Patient deleted successfully' })
    } catch (error) {
        return handleApiError(error)
    }
}
