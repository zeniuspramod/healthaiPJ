import { redirect } from 'next/navigation'
import { ServiceURLs } from '@healthai/config'

/**
 * Login Page - Redirects to Auth Gateway
 * 
 * The Hospital Portal uses centralized authentication via the Auth Gateway.
 * This page simply redirects unauthenticated users to the Auth Gateway login.
 * 
 * Requirements: 21.2, 21.3
 */
export default function LoginPage() {
  // Build the login URL - the auth gateway determines the callback URL based on portal type
  // The returnUrl parameter is optional; auth gateway uses buildRedirectUrl() internally
  const loginUrl = `${ServiceURLs.authGateway.public}/login?portal=hospital`
  
  redirect(loginUrl)
}
