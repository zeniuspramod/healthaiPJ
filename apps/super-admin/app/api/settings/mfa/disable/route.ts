
import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { getCurrentUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
    const session = await getCurrentUser()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        await managementDb.authIdentity.update({
            where: { email: session.user.email },
            data: {
                mfaEnabled: false,
                mfaSecret: null,
                mfaMethod: null
            }
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error disabling MFA:', error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
