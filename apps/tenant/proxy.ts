import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

/**
 * Next.js Proxy for Tenant Isolation
 * 
 * This middleware runs on every request and enforces:
 * 1. Authentication for protected routes
 * 2. Tenant validation for API routes
 * 3. Subdomain-based tenant routing
 * 4. Cross-tenant access prevention
 */

// Routes that don't require authentication
const publicRoutes = [
  '/login',
  '/api/auth',
  '/api/health',
  '/_next',
  '/favicon.ico',
  '/public',
  '/signup',
  '/api/register-tenant',
  '/api/internal/sync-tenant',
  '/api/internal/admins', // Allow internal admin fetching
  '/api/check-subdomain',
  '/api/subscription-plans'
]

// API routes that require tenant isolation
const protectedApiRoutes = [
  '/api/patients',
  '/api/appointments',
  '/api/clinical',
  '/api/inpatient',
  '/api/pharmacy',
  '/api/laboratory',
  '/api/staff',
  '/api/messages',
  '/api/prescriptions',
  '/api/referrals',
  '/api/reminders',
  '/api/surgeries',
  '/api/telehealth',
  '/api/triage',
  '/api/vital-signs',
  '/api/outpatient',
  '/api/operation-theaters',
  '/api/symptoms',
  '/api/doctors',
  '/api/dashboard',
  '/api/integrations',
  '/api/ai',
  '/api/users'
]

function isPublicRoute(pathname: string): boolean {
  if (pathname === '/') return true
  return publicRoutes.some(route => pathname.startsWith(route))
}

function isProtectedApiRoute(pathname: string): boolean {
  return protectedApiRoutes.some(route => pathname.startsWith(route))
}

function getTenantFromHost(host: string | null): string | null {
  if (!host) return null

  const parts = host.split('.')
  if (parts.length < 2) return null

  const subdomain = parts[0]

  // Skip common subdomains
  if (['www', 'app', 'api', 'admin', 'localhost'].includes(subdomain)) {
    return null
  }

  // Validate subdomain format
  if (!/^[a-z0-9-]+$/.test(subdomain)) {
    return null
  }

  return subdomain
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const host = request.headers.get('host')

  // Skip middleware for public routes
  if (isPublicRoute(pathname)) {
    return NextResponse.next()
  }

  try {
    // Get the JWT token from the request
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })

    // Check if user is authenticated
    if (!token) {
      if (isProtectedApiRoute(pathname)) {
        return NextResponse.json(
          {
            error: {
              code: 'UNAUTHORIZED',
              message: 'Authentication required'
            }
          },
          { status: 401 }
        )
      }

      // Redirect to login for protected pages
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', request.url)
      return NextResponse.redirect(loginUrl)
    }

    // Validate portal access - ensure user is accessing correct portal
    if (token.portal !== 'tenant') {
      return NextResponse.json(
        {
          error: {
            code: 'FORBIDDEN',
            message: 'Invalid portal access. This is the Tenant Portal.'
          }
        },
        { status: 403 }
      )
    }

    // Extract subdomain and validate tenant context
    const subdomain = getTenantFromHost(host)
    const tokenTenantId = token.tenantId as string
    const tokenSubdomain = token.subdomain as string | undefined

    // For subdomain-based access, validate subdomain matches token
    if (subdomain && tokenSubdomain && subdomain !== tokenSubdomain) {
      console.error(`Subdomain mismatch: URL subdomain '${subdomain}' does not match token subdomain '${tokenSubdomain}'`)

      if (isProtectedApiRoute(pathname)) {
        return NextResponse.json(
          {
            error: {
              code: 'FORBIDDEN',
              message: 'Subdomain access denied. You do not have access to this tenant.'
            }
          },
          { status: 403 }
        )
      }

      // Redirect to correct subdomain or login
      const correctUrl = new URL(request.url)
      if (tokenSubdomain) {
        correctUrl.hostname = `${tokenSubdomain}.${correctUrl.hostname.split('.').slice(1).join('.')}`
      } else {
        // No subdomain in token, redirect to login
        correctUrl.pathname = '/login'
        correctUrl.search = ''
      }
      return NextResponse.redirect(correctUrl)
    }

    // For API routes, add tenant context headers for downstream processing
    if (isProtectedApiRoute(pathname)) {
      const requestHeaders = new Headers(request.headers)
      requestHeaders.set('x-tenant-id', tokenTenantId)
      requestHeaders.set('x-user-id', token.id as string)
      requestHeaders.set('x-user-role', token.role as string)

      if (tokenSubdomain) {
        requestHeaders.set('x-subdomain', tokenSubdomain)
      }

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      })
    }

    // For page routes, continue normally
    return NextResponse.next()

  } catch (error) {
    console.error('Middleware error:', error)

    if (isProtectedApiRoute(pathname)) {
      return NextResponse.json(
        {
          error: {
            code: 'INTERNAL_ERROR',
            message: 'Authentication validation failed'
          }
        },
        { status: 500 }
      )
    }

    // Redirect to login on error
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}