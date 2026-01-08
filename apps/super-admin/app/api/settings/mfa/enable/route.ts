
import { NextRequest, NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'
import { MfaService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const enableSchema = z.object({
    token: z.string().length(6),
    secret: z.string().min(1)
})

export async function POST(req: NextRequest) {
    const session = await getCurrentUser()
    if (!session || !session.user) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const body = await req.json()
        const validation = enableSchema.safeParse(body)

        if (!validation.success) {
            return new NextResponse(validation.error.issues[0].message, { status: 400 })
        }

        const { token, secret } = validation.data

        // Verify the token against the provided secret
        const isValid = MfaService.verifyToken(token, secret)

        if (!isValid) {
            return new NextResponse("Invalid MFA code", { status: 400 })
        }

        // Enable MFA in DB
        await managementDb.authIdentity.update({
            where: { email: session.user.email },
            data: {
                mfaEnabled: true,
                mfaSecret: secret,
                mfaMethod: 'app'
            }
        })

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Error enabling MFA:', error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
