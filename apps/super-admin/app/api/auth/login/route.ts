// Super Admin login endpoint
// POST /api/auth/login
// Expects { email, password } in JSON body
// Validates credentials via AuthIdentityService and creates a session using CrossPortalSessionService.
// Sets an httpOnly cookie `auth_token` for subsequent requests.

import { NextRequest, NextResponse } from 'next/server'
import { AuthIdentityService } from '@healthai/services'
import { CrossPortalSessionService } from '@healthai/services'

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await req.json()
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
    }

    // Validate credentials against AuthIdentity (central auth DB)
    const identity = await AuthIdentityService.findIdentity(email)
    if (!identity) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Verify password
    const isValidPassword = await AuthIdentityService.verifyPassword(identity, password)
    if (!isValidPassword) {
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    // Check if account is active
    if (!identity.isActive) {
      return NextResponse.json({ error: 'Account is disabled' }, { status: 401 })
    }

    // Create a session token (JWT or opaque) for the user
    const session = await CrossPortalSessionService.createSession({
      userId: identity.userId,
      email: identity.email,
      role: identity.role,
      tenantId: identity.tenantId,
      tenantType: null,
      deploymentModel: null,
      databaseUrl: null,
      targetPortal: 'super_admin',
    })

    // Set cookie
    const response = NextResponse.json({ success: true })
    response.cookies.set('auth_token', session.sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    })
    return response
  } catch (err: any) {
    console.error('[SuperAdmin] Login error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
