import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { auth } from '@/auth'
import { withLicense } from '@/lib/middleware/license-validation'

/**
 * Mark telehealth session as ended
 */
export const POST = withLicense('telehealth', async (
    request: Request,
    { params }: { params: Promise<{ appointmentId: string }> }
) => {
    try {
        const session = await auth()

        if (!session?.user) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { appointmentId } = await params
        const body = await request.json().catch(() => ({}))
        const { duration, notes } = body
 const prisma = await getDbClient()
        // Update appointment status to completed
        const appointment = await prisma.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'completed',
                ...(notes && { notes }),
                updatedAt: new Date(),
            },
        })

        // Update telehealth session status and end time
        await prisma.telehealthSession.update({
            where: { appointmentId },
            data: {
                status: 'completed',
                endTime: new Date(),
            },
        }).catch((error: any) => {
            console.error('Error updating telehealth session:', error)
            // Don't fail if session doesn't exist
        })

        // Note: Recording URL retrieval from Daily.co should be implemented
        // as a background job or webhook handler since recordings are not
        // immediately available after session ends

        return NextResponse.json({
            success: true,
            message: 'Session ended',
            appointment: {
                id: appointment.id,
                status: appointment.status,
                duration: duration || appointment.duration,
            },
        })
    } catch (error) {
        console.error('Error ending telehealth session:', error)
        return NextResponse.json(
            { error: 'Failed to end session' },
            { status: 500 }
        )
    }
})
