import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from "@/lib/db-client"
import { auth } from '@/auth'

/**
 * GET /api/patients/[id]/telehealth-recordings
 * Get all telehealth recordings for a patient
 */
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const prisma = await getDbClient()
        const session = await auth()

        if (!session?.user) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { id: patientId } = await params

        // Get all completed telehealth appointments with recordings
        const appointments = await prisma.appointment.findMany({
            where: {
                patientId,
                type: 'telehealth',
                status: 'completed',
                telehealthSession: {
                    status: 'completed',
                },
            },
            include: {
                doctor: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                telehealthSession: {
                    select: {
                        id: true,
                        roomUrl: true,
                        recordingUrl: true,
                        startTime: true,
                        endTime: true,
                        status: true,
                    },
                },
            },
            orderBy: {
                appointmentDate: 'desc',
            },
        })

        // Transform the data for frontend consumption
        const recordings = appointments.map((appointment) => ({
            id: appointment.id,
            appointmentDate: appointment.appointmentDate,
            duration: appointment.duration,
            reasonForVisit: appointment.reasonForVisit,
            doctor: {
                id: appointment.doctor.id,
                name: `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`,
            },
            session: {
                id: appointment.telehealthSession?.id,
                recordingUrl: appointment.telehealthSession?.recordingUrl,
                startTime: appointment.telehealthSession?.startTime,
                endTime: appointment.telehealthSession?.endTime,
                actualDuration: appointment.telehealthSession?.startTime && appointment.telehealthSession?.endTime
                    ? Math.round(
                        (new Date(appointment.telehealthSession.endTime).getTime() -
                            new Date(appointment.telehealthSession.startTime).getTime()) /
                        (1000 * 60)
                    )
                    : null,
            },
        }))

        return NextResponse.json({
            success: true,
            recordings,
            total: recordings.length,
        })
    } catch (error) {
        console.error('Error fetching telehealth recordings:', error)
        return NextResponse.json(
            { error: 'Failed to fetch recordings' },
            { status: 500 }
        )
    }
}
