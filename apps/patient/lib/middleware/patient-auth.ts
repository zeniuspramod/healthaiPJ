import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'

/**
 * Patient Authentication Middleware
 * Ensures only authenticated patients can access protected routes
 */

export interface PatientSession {
  user: {
    id: string
    email: string
    name: string
    firstName: string
    lastName: string
    role: string
    tenantId: string
    patientId: string
    portal: string
  }
}

/**
 * Middleware to protect patient routes
 */
export async function withPatientAuth(
  request: NextRequest,
  handler: (request: NextRequest, session: PatientSession) => Promise<NextResponse>
) {
  try {
    const session = await auth()

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Verify user is a patient
    if (session.user.role !== 'patient') {
      return NextResponse.json(
        { error: 'Access denied: Patient access only' },
        { status: 403 }
      )
    }

    // Verify portal claim
    if (session.user.portal !== 'patient') {
      return NextResponse.json(
        { error: 'Access denied: Invalid portal token' },
        { status: 403 }
      )
    }

    // Verify patient has patientId
    if (!session.user.patientId) {
      return NextResponse.json(
        { error: 'Access denied: Patient ID required' },
        { status: 403 }
      )
    }

    return handler(request, session as PatientSession)
  } catch (error) {
    console.error('Patient auth middleware error:', error)
    return NextResponse.json(
      { error: 'Authentication error' },
      { status: 500 }
    )
  }
}

/**
 * Extract tenant ID from subdomain or session
 */
export function extractTenantId(request: NextRequest, session?: PatientSession): string | null {
  // First try to get from session
  if (session?.user?.tenantId) {
    return session.user.tenantId
  }

  // Then try to extract from subdomain
  const host = request.headers.get('host')
  if (host) {
    const parts = host.split('.')
    if (parts.length > 2 && parts[parts.length - 2] === 'patient-portal') {
      return parts[0]
    }
  }

  return null
}

/**
 * Validate patient can only access their own data
 */
export function validatePatientAccess(
  session: PatientSession,
  requestedPatientId: string
): boolean {
  return session.user.patientId === requestedPatientId
}

/**
 * Get patient context from session
 */
export function getPatientContext(session: PatientSession) {
  return {
    patientId: session.user.patientId,
    tenantId: session.user.tenantId,
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
  }
}