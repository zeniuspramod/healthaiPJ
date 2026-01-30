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

        // Upsert Lifestyle
        const lifestyle = await prisma.patientLifestyle.upsert({
            where: {
                patientId: id,
            },
            create: {
                patientId: id,
                dietaryHabits: body.dietaryHabits,
                exerciseFrequency: body.exerciseFrequency,
                sleepDuration: body.sleepDuration,
                smokingStatus: body.smokingStatus,
                alcoholConsumption: body.alcoholConsumption,
                stressLevel: body.stressLevel,
            },
            update: {
                dietaryHabits: body.dietaryHabits,
                exerciseFrequency: body.exerciseFrequency,
                sleepDuration: body.sleepDuration,
                smokingStatus: body.smokingStatus,
                alcoholConsumption: body.alcoholConsumption,
                stressLevel: body.stressLevel,
            },
        })

        // Automatically create history entry
        await prisma.lifestyleHistory.create({
            data: {
                tenantId: session.user.tenantId,
                patientId: id,
                dietaryHabits: body.dietaryHabits,
                exerciseFrequency: body.exerciseFrequency,
                sleepDuration: body.sleepDuration,
                smokingStatus: body.smokingStatus,
                alcoholConsumption: body.alcoholConsumption,
                stressLevel: body.stressLevel,
                notes: body.notes || "Lifestyle updated",
                recordedBy: session.user.id,
            },
        })

        return successResponse(lifestyle)
    } catch (error) {
        return handleApiError(error)
    }
}
