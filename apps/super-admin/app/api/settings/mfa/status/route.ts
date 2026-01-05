
import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { getCurrentUser } from '@/lib/auth'

export async function GET(req: NextRequest) {
    const session = await getCurrentUser()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const identity = await managementDb.authIdentity.findUnique({
            where: { email: session.user.email },
            select: { mfaEnabled: true, mfaMethod: true }
        })

        if (!identity) {
            return new NextResponse("Identity not found", { status: 404 })
        }

        return NextResponse.json({
            enabled: identity.mfaEnabled,
            method: identity.mfaMethod
        })
    } catch (error: any) {
        console.error('Error fetching MFA status:', error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
