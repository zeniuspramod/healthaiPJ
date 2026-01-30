import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getDbClient } from "@/lib/db-client"
import { withLicense } from '@/lib/middleware/license-validation'

/**
 * GET /api/telehealth/sessions
 * Get telehealth sessions by appointment ID
 */
export const GET = withLicense('telehealth', async (request: Request) => {
    try {

        const session = await auth()
        if (!session?.user) {
            return NextResponse.json(
                { success: false, error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { searchParams } = new URL(request.url)
        const appointmentId = searchParams.get('appointmentId')

        if (!appointmentId) {
            return NextResponse.json(
                { success: false, error: 'appointmentId is required' },
                { status: 400 }
            )
        }

        // Get telehealth session
         const prisma = await getDbClient()
        const telehealthSession = await prisma.telehealthSession.findUnique({
            where: { appointmentId },
        })

        if (!telehealthSession) {
            return NextResponse.json(
                { success: false, error: 'Telehealth session not found' },
                { status: 404 }
            )
        }

        return NextResponse.json({
            success: true,
            data: [telehealthSession], // Return as array for compatibility
        })
    } catch (error: any) {
        console.error('Error fetching telehealth session:', error)
        return NextResponse.json(
            { success: false, error: error.message || 'Internal server error' },
            { status: 500 }
        )
    }
})
