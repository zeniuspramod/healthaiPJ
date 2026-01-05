
import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { MfaService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
    const session = await getCurrentUser()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const secret = MfaService.generateSecret(session.user.email)
        const qrCode = await MfaService.generateQrCode(session.user.email, secret, 'HealthAI Platform')

        // We DO NOT save the secret yet. It is saved only upon strict verification.
        // The client must send the secret back with the code to verify.
        // Alternatively, we could save it as "pending" in DB, but AuthIdentity schema doesn't have "pendingMfaSecret".
        // Strategy: Return secret to client, Client sends secret + code to /enable.
        // This is stateless and secure enough for this step as long as we verify before saving.

        return NextResponse.json({
            secret,
            qrCode
        })
    } catch (error: any) {
        console.error('Error generating MFA setup:', error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
