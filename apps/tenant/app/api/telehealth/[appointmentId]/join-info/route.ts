import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { getJoinInfo } from '@/lib/services/telehealth-service'
import { withLicense } from '@/lib/middleware/license-validation'

export const GET = withLicense('telehealth', async (
    request: NextRequest,
    { params }: { params: Promise<{ appointmentId: string }> }
) => {
    try {
        const session = await auth()

        if (!session?.user) {
            return NextResponse.json(
                { error: 'Unauthorized - Please sign in' },
                { status: 401 }
            )
        }

        const { appointmentId } = await params

        // Get join information using telehealth service
        const joinInfo = await getJoinInfo(
            appointmentId,
            session.user.id,
            session.user.tenantId,
            session.user.role // Pass user role for authorization
        )

        return NextResponse.json({
            success: true,
            ...joinInfo,
        })
    } catch (error) {
        console.error('Error getting telehealth join info:', error)

        // Log more details for debugging
        if (error instanceof Error) {
            console.error('Error name:', error.name)
            console.error('Error message:', error.message)
            console.error('Error stack:', error.stack)
        }

        return NextResponse.json(
            {
                error: error instanceof Error ? error.message : 'Internal server error',
                // Include error details in development
                ...(process.env.NODE_ENV === 'development' && error instanceof Error && {
                    details: error.message,
                    stack: error.stack
                })
            },
            { status: 500 }
        )
    }
})
