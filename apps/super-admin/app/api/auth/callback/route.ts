import { NextRequest, NextResponse } from 'next/server'
import { CrossPortalSessionService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { ServiceURLs } from '@healthai/config'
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
    const authGatewayUrl = ServiceURLs.authGateway.public
    return NextResponse.redirect(new URL(`${authGatewayUrl}/login?error=${error}`, baseUrl))
}

function redirectToDashboard(sessionToken: string, request: NextRequest) {
    // Use ServiceURLs for consistent configuration management
    const baseUrl = ServiceURLs.superAdmin.public

    console.log('[Callback] ===== REDIRECT TO DASHBOARD =====')
    console.log('[Callback] request.url:', request.url)
    console.log('[Callback] Final baseUrl:', baseUrl)
    
    const response = NextResponse.redirect(new URL('/dashboard', baseUrl))

    // Determine if we're in a secure context (HTTPS)
    const isSecure = request.url.startsWith('https://') || process.env.NODE_ENV === 'production'

    console.log('[Callback] Cookie settings:')
    console.log('[Callback]   - domain: NOT SET (will default to current domain)')
    console.log('[Callback]   - secure:', isSecure)
    console.log('[Callback]   - token length:', sessionToken.length)

    // Set cookie with session token
    // IMPORTANT: Do NOT set domain attribute - let it default to current domain
    const sessionExpiry = parseInt(process.env.SESSION_SUPER_ADMIN_REFRESH_EXPIRY || '604800', 10) // Default 7 days
    response.cookies.set('auth_token', sessionToken, {
        httpOnly: true,
        secure: isSecure,
        sameSite: 'lax',
        maxAge: sessionExpiry,
        path: '/',
        // NO domain attribute - browser will use current domain automatically
    })

    console.log('[Callback] Cookie set successfully (no domain attribute)')
    console.log('[Callback] Redirecting to:', new URL('/dashboard', baseUrl).toString())
    console.log('[Callback] ===== END REDIRECT =====')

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
        // Log error for debugging (structured logging should be used in production)
        // TODO: Replace with proper logging infrastructure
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
    try {
        // Validate query parameters
        const searchParams = request.nextUrl.searchParams
        const validation = callbackQuerySchema.safeParse({
            code: searchParams.get('code'),
        })

        if (!validation.success) {
            // TODO: Add audit logging for failed authentication attempts
            return redirectToLogin('missing_code', request.url)
        }

        const { code } = validation.data

        // Exchange code for session token
        const sessionToken = await CrossPortalSessionService.exchangeCodeForSession(code)

        if (!sessionToken) {
            // TODO: Add audit logging for invalid/expired codes
            return redirectToLogin('invalid_code', request.url)
        }

        // TODO: Add audit logging for successful authentication

        return redirectToDashboard(sessionToken, request)
    } catch (error) {
        // TODO: Add audit logging for callback errors
        return handleError(error, request)
    }
}

// ============================================================================
// SECTION 5: EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(handleGet, RateLimitPresets.auth)
