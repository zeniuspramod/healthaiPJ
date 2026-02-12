import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// ============================================================================
// SECTION 1: VALIDATION SCHEMA
// ============================================================================

const callbackQuerySchema = z.object({
    code: z.string().min(1, 'Authorization code is required'),
})

// ============================================================================
// SECTION 2: RESPONSE HELPERS
// ============================================================================

function redirectToLogin(error: string, baseUrl: string) {
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL || 'http://localhost:3004'
    return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=${error}`, baseUrl))
}

function redirectToDashboard(sessionToken: string, request: NextRequest) {
    
     console.log('[Callback] NEXT_PUBLIC_SUPER_ADMIN_URL:', process.env.NEXT_PUBLIC_SUPER_ADMIN_URL)
    console.log('[Callback] request.url:', request.url)
    console.log('[Callback] request.url.origin:', new URL(request.url).origin)
    
    
    const baseUrl = process.env.NEXT_PUBLIC_SUPER_ADMIN_URL || new URL(request.url).origin
    const response = NextResponse.redirect(new URL('/dashboard', baseUrl))

    // Determine if we're in a secure context (HTTPS)
    const isSecure = request.url.startsWith('https://') || process.env.NODE_ENV === 'production'
    
    // Extract domain for cookie (remove port if present)
    const urlObj = new URL(request.url)
    const domain = urlObj.hostname

    // Set cookie with session token
    response.cookies.set('auth_token', sessionToken, {
        httpOnly: true,
        secure: isSecure,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7, // 7 days - TODO: Use SESSION_SUPER_ADMIN_REFRESH_EXPIRY from config
        path: '/',
        // Don't set domain for localhost, but set it for production domains
        ...(domain !== 'localhost' && !domain.startsWith('127.') && { domain }),
    })

    return response
}

// ============================================================================
// SECTION 3: ERROR HANDLER
// ============================================================================

function handleError(error: unknown, request: NextRequest): NextResponse {
    if (error instanceof z.ZodError) {
        return redirectToLogin('invalid_request', request.url)
    }
    
    if (error instanceof Error) {
        // Log error for debugging but don't expose details to user
        console.error('[Auth Callback] Error:', error.message)
    }
    
    return redirectToLogin('server_error', request.url)
}

// ============================================================================
// SECTION 4: ROUTE HANDLER
// ============================================================================

/**
 * GET /api/auth/callback
 * 
 * Description: OAuth callback handler for cross-portal authentication
 * Exchanges authorization code for session token and sets auth cookie
 * 
 * Authentication: Public (validates code)
 * Rate Limit: RateLimitPresets.auth (5 req/15min)
 * 
 * Query Parameters:
 * - code: Authorization code from auth gateway
 * 
 * Response:
 * - 302: Redirect to dashboard on success
 * - 302: Redirect to login with error on failure
 */
async function handleGet(request: NextRequest) {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
    
    try {
        // Validate query parameters
        const searchParams = request.nextUrl.searchParams
        const validation = callbackQuerySchema.safeParse({
            code: searchParams.get('code'),
        })

        if (!validation.success) {
            // TODO: Add audit logging when AuditLogger is implemented
            console.error('[Auth Callback] Missing or invalid code parameter', { ip })
            return redirectToLogin('missing_code', request.url)
        }

        const { code } = validation.data

        // Exchange code for session token
        const sessionToken = await CrossPortalSessionService.exchangeCodeForSession(code)

        if (!sessionToken) {
            // TODO: Add audit logging when AuditLogger is implemented
            console.error('[Auth Callback] Invalid or expired exchange code', { ip })
            return redirectToLogin('invalid_code', request.url)
        }

        // TODO: Add audit logging for successful authentication
        console.log('[Auth Callback] Authentication successful', { ip })

        return redirectToDashboard(sessionToken, request)
    } catch (error) {
        // TODO: Add audit logging when AuditLogger is implemented
        console.error('[Auth Callback] Error during callback', { 
            error: error instanceof Error ? error.message : 'unknown',
            ip 
        })
        return handleError(error, request)
    }
}

// ============================================================================
// SECTION 5: EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(handleGet, RateLimitPresets.auth)
