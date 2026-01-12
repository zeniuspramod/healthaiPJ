import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { UserResolverService, CrossPortalSessionService, RateLimiter } from '@healthai/services'

// Rate limiter: 5 login attempts per minute per IP
const loginRateLimiter = new RateLimiter({
    maxRequests: 5,
    windowMs: 60 * 1000, // 1 minute
})

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1)
})

export async function POST(req: NextRequest) {
    try {
        // ═══════════════════════════════════════════════════════════
        // 1. RATE LIMITING CHECK
        // ═══════════════════════════════════════════════════════════
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim()
            || req.headers.get('x-real-ip')
            || 'unknown'

        const rateLimit = loginRateLimiter.check(ip)

        if (!rateLimit.allowed) {
            const resetIn = Math.ceil((rateLimit.resetAt - Date.now()) / 1000)
            console.log(`[Auth Gateway] Rate limit exceeded for IP: ${ip}`)

            return NextResponse.json(
                {
                    success: false,
                    error: `Too many login attempts. Please try again in ${resetIn} seconds.`
                },
                {
                    status: 429,
                    headers: {
                        'X-RateLimit-Limit': '5',
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': rateLimit.resetAt.toString(),
                        'Retry-After': resetIn.toString(),
                    }
                }
            )
        }

        // ═══════════════════════════════════════════════════════════
        // 2. VALIDATE REQUEST BODY
        // ═══════════════════════════════════════════════════════════
        const body = await req.json()
        const validation = loginSchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                {
                    success: false,
                    error: validation.error.errors[0].message
                },
                { status: 400 }
            )
        }

        const { email, password } = validation.data

        // 2. Resolve user context
        const resolver = UserResolverService
        const resolution = await resolver.resolveUser(email, password)

        if (!resolution) {
            return NextResponse.json(
                { success: false, error: 'Invalid email or password' },
                { status: 401 }
            )
        }

        // 3. Check for MFA
        if (resolution.mfaEnabled) {
            console.log(`[Auth Gateway] MFA required for ${email}`)
            return NextResponse.json({
                success: true,
                mfaRequired: true,
                mfaMethod: resolution.mfaMethod || 'app',
                identityId: resolution.identityId,
                maskedPhone: resolution.phone ? maskPhone(resolution.phone) : null
            })
        }

        // 4. Create cross-portal session (No MFA or MFA not enabled)
        const session = await CrossPortalSessionService.createSession({
            userId: resolution.userId,
            email: resolution.email,
            role: resolution.role,
            tenantId: resolution.tenantId,
            tenantType: resolution.tenantType,
            deploymentModel: resolution.deploymentModel,
            databaseUrl: resolution.databaseUrl,
            targetPortal: resolution.targetPortal,
            firstName: resolution.firstName,      // ✅ Store profile data
            lastName: resolution.lastName,        // ✅ Store profile data
            tenantName: resolution.tenantName,    // ✅ Store profile data
            ipAddress: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined,
            userAgent: req.headers.get('user-agent') || undefined
        })

        // Generate Exchange Code
        const exchangeCode = await CrossPortalSessionService.createExchangeCode(session.sessionToken)
        const redirectUrlWithCode = `${resolution.redirectUrl}?code=${exchangeCode}`

        // 5. Set session cookie (for same-domain requests)
        const response = NextResponse.json({
            success: true,
            redirectUrl: redirectUrlWithToken,
            user: {
                id: resolution.userId,
                email: resolution.email,
                name: `${resolution.firstName} ${resolution.lastName}`,
                role: resolution.role
            }
        })


        // HTTP-only cookie for security
        response.cookies.set('auth_token', session.sessionToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 24 * 60 * 60, // 24 hours
            path: '/'
        })

        console.log(`[Auth Gateway] Login successful: ${email} → ${resolution.targetPortal}`)

        return response
    } catch (error: any) {
        console.error('[Auth Gateway] Login error:', error)

        return NextResponse.json(
            {
                success: false,
                error: error.message === 'Invalid credentials'
                    ? 'Invalid email or password'
                    : error.message === 'Account is disabled'
                        ? 'Your account has been deactivated. Please contact your administrator.'
                        : 'An error occurred. Please try again.'
            },
            { status: 401 }
        )
    }
}

function maskPhone(phone: string): string {
    if (!phone || phone.length < 4) return '***'
    return `***-***-${phone.slice(-4)}`
}
