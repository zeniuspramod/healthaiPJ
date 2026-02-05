import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { ServiceURLs } from '@healthai/config'

/**
 * Logout Route
 * 
 * Clears the auth_token cookie and redirects to Auth Gateway logout.
 * 
 * Requirements: 22.3
 */
export async function GET(request: NextRequest) {
  // Clear the auth cookie
  const cookieStore = await cookies()
  cookieStore.delete('auth_token')
  
  // Redirect to Auth Gateway logout endpoint
  const logoutUrl = `${ServiceURLs.authGateway.public}/logout?returnUrl=${encodeURIComponent(ServiceURLs.hospital.public)}`
  
  return NextResponse.redirect(logoutUrl)
}
