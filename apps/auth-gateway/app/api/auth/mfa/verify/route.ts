import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService, MfaService, CrossPortalSessionService, UserResolverService } from '@healthai/services'
import { z } from 'zod'

const verifySchema = z.object({
    identityId: z.string().cuid('Invalid identity ID'),
    token: z.string().length(6, 'Token must be 6 digits')
})

export async function POST(req: NextRequest) {
    try {
        const body = await req.json()
        const validation = verifySchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                { success: false, error: validation.error.errors[0].message },
                { status: 400 }
            )
        }

        const { identityId, token } = validation.data

        // 1. Fetch Identity
        const identity = await AuthIdentityService.findIdentityById(identityId)
        if (!identity) {
            return NextResponse.json(
                { success: false, error: 'Identity not found' },
                { status: 401 }
            )
        }

        // 2. Verify Token
        if (!identity.mfaEnabled || !identity.mfaSecret) {
            // Should not happen in this flow, but good safety check
            return NextResponse.json(
                { success: false, error: 'MFA is not enabled for this user' },
                { status: 400 }
            )
        }

        const isValid = MfaService.verifyToken(token, identity.mfaSecret)
        if (!isValid) {
            return NextResponse.json(
                { success: false, error: 'Invalid MFA code' },
                { status: 401 }
            )
        }

        // 3. Resolve Tenant Context & Others (Need to re-resolve or re-construct context)
        // Since we have identity, we can manually construct minimal info or use Resolver helper?
        // UserResolverService usually takes email/password. We don't want to ask for password again.
        // We can fetch profile manually or update UserResolverService to support "resolveByIdentity"
        // Let's manual fetch for now to avoid circular dependencies or complex refactors, 
        // relying on what UserResolverService does in steps 3, 4, 5.

        // Actually, UserResolverService.resolveUser does a lot of logic (tenant context, redirect url).
        // It might be cleaner to add `UserResolverService.resolveByIdentity(identity)`
        // For now, I will replicate the necessary parts or add a helper in UserResolverService.
        // Let's add a helper in UserResolverService called `resolveSessionContext` that takes an identity.

        const resolution = await UserResolverService.resolveByIdentity(identity)

        if (!resolution) {
            return NextResponse.json(
                { success: false, error: 'Failed to resolve user context' },
                { status: 500 }
            )
        }

        // 4. Create Session
        const session = await CrossPortalSessionService.createSession({
            userId: resolution.userId,
            email: resolution.email,
            role: resolution.role,
            tenantId: resolution.tenantId,
            tenantType: resolution.tenantType,
            deploymentModel: resolution.deploymentModel,
            databaseUrl: resolution.databaseUrl,
            targetPortal: resolution.targetPortal,
            ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
            userAgent: req.headers.get('user-agent') || undefined
        })

        // Generate Exchange Code
        const exchangeCode = await CrossPortalSessionService.createExchangeCode(session.sessionToken)
        const redirectUrlWithCode = `${resolution.redirectUrl}?code=${exchangeCode}`

        const response = NextResponse.json({
            success: true,
            redirectUrl: redirectUrlWithCode,
            user: {
                id: resolution.userId,
                email: resolution.email,
                name: `${resolution.firstName} ${resolution.lastName}`,
                role: resolution.role
            }
        })

        // HTTP-only cookie
        response.cookies.set('auth_token', session.sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60,
            path: '/'
        })

        console.log(`[Auth Gateway] MFA Verified: ${identity.email}`)

        return response

    } catch (error: any) {
        console.error('[Auth Gateway] MFA Verify Error:', error)
        return NextResponse.json(
            { success: false, error: 'An error occurred during verification' },
            { status: 500 }
        )
    }
}
