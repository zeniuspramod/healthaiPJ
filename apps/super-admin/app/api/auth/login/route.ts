// Super Admin login endpoint
// POST /api/auth/login
// Expects { email, password } in JSON body
// Validates credentials via AuthIdentityService and creates a session using CrossPortalSessionService.
// Sets an httpOnly cookie `auth_token` for subsequent requests.

import { NextRequest, NextResponse } from 'next/server';
import { AuthIdentityService } from '@healthai/services';
import { CrossPortalSessionService } from '@healthai/services';

export async function POST(req: NextRequest) {
    try {
        const { email, password } = await req.json();
        if (!email || !password) {
            return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
        }

        // Validate credentials against AuthIdentity (central auth DB)
        const identity = await AuthIdentityService.validateCredentials(email, password);
        if (!identity) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        // Create a session token (JWT or opaque) for the user
        const session = await CrossPortalSessionService.createSession({
            userId: identity.id,
            email: identity.email,
            role: identity.role,
            // For super‑admin we use the management portal
            targetPortal: 'super_admin',
            tenantId: null,
        });

        // Set cookie
        const response = NextResponse.json({ success: true });
        response.cookies.set('auth_token', session.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
            path: '/',
        });
        return response;
    } catch (err: any) {
        console.error('[SuperAdmin] Login error:', err);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
