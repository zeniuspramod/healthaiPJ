import { NextRequest, NextResponse } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { auth } from '@/auth'
import { IntegrationConfigService } from '@/lib/services/integration-config-service'
import { createDailyProvider } from '@/lib/integrations/providers/daily'
import { decryptConfig } from '@/lib/integrations/encryption'
import type { DailyConfig } from '@/lib/integrations/types'
import { withLicense } from '@/lib/middleware/license-validation'

/**
 * Start telehealth session and create Daily.co room
 */
export const POST = withLicense('telehealth', async (
    request: NextRequest,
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
        const prisma = await getDbClient()

        // Get appointment details with tenant isolation
        const appointment = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                patient: true,
                doctor: true,
            },
        })

        if (!appointment) {
            return NextResponse.json(
                { error: 'Appointment not found' },
                { status: 404 }
            )
        }

        // Check if telehealth session already exists
        let telehealthSession = await prisma.telehealthSession.findUnique({
            where: { appointmentId },
        })

        // If no session exists, create Daily.co room
        if (!telehealthSession) {
            try {
                // Get Daily.co integration using integration config service
                const dailyIntegration = await IntegrationConfigService.getIntegration(session.user.tenantId, 'daily')
                if (!dailyIntegration) {
                    throw new Error('Daily.co integration not configured')
                }
                const dailyConfig = decryptConfig(dailyIntegration.config as unknown as string) as DailyConfig
                const dailyProvider = createDailyProvider(dailyConfig)

                // Create room
                const roomName = `appointment-${appointmentId}`
                const room = await dailyProvider.createRoom({
                    name: roomName,
                    privacy: 'private',
                    properties: {
                        enableScreenshare: true,
                        enableChat: true,
                    },
                })

                if (!room.success || !room.room) {
                    throw new Error('Failed to create Daily.co room')
                }

                // Create telehealth session
                telehealthSession = await prisma.telehealthSession.create({
                    data: {
                        appointmentId,
                        roomUrl: room.room.url,
                        roomId: room.room.name,
                        provider: 'daily',
                        status: 'active',
                        startTime: new Date(),
                    },
                })
            } catch (error) {
                console.error('Error creating Daily.co room:', error)
                return NextResponse.json(
                    { error: 'Failed to create telehealth room' },
                    { status: 500 }
                )
            }
        } else {
            // Update existing session to active
            telehealthSession = await prisma.telehealthSession.update({
                where: { appointmentId },
                data: {
                    status: 'active',
                    startTime: telehealthSession.startTime || new Date(),
                },
            })
        }

        // Generate meeting token for the doctor (owner)
        // We need to get the integration config again if we didn't just create the room
        const dailyIntegration = await IntegrationConfigService.getIntegration(session.user.tenantId, 'daily')
        if (!dailyIntegration) {
            throw new Error('Daily.co integration not configured')
        }
        const dailyConfig = decryptConfig(dailyIntegration.config as unknown as string) as DailyConfig
        const dailyProvider = createDailyProvider(dailyConfig)

        const tokenResult = await dailyProvider.createMeetingToken(telehealthSession.roomId, {
            userName: session.user.name || 'Doctor',
            isOwner: true,
            enableScreenshare: true,
            enableRecording: true,
            exp: Math.floor(Date.now() / 1000) + 3600, // 1 hour expiration
        })

        if (!tokenResult.success || !tokenResult.token) {
            console.error('Failed to create meeting token:', tokenResult.error)
            // We continue even if token creation fails, but the user might have issues joining if room is private
        }

        // Update appointment status to in-progress
        await prisma.appointment.update({
            where: { id: appointmentId },
            data: {
                status: 'in-progress',
                updatedAt: new Date(),
            },
        })

        return NextResponse.json({
            success: true,
            message: 'Session started',
            session: {
                id: telehealthSession.id,
                roomUrl: telehealthSession.roomUrl,
                roomId: telehealthSession.roomId,
                status: telehealthSession.status,
                token: tokenResult.token, // Return the token
            },
        })
    } catch (error) {
        console.error('Error starting telehealth session:', error)
        return NextResponse.json(
            { error: 'Failed to start session' },
            { status: 500 }
        )
    }
})
