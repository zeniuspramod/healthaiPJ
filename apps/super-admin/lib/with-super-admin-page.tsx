"use client"

import { ComponentType } from "react"

/**
 * Higher-order component to protect super admin pages
 * 
 * NOTE: Authentication is now handled by middleware.
 * This HOC is kept for backward compatibility but just passes through the component.
 * The middleware validates Auth Gateway tokens and redirects unauthorized users.
 */
export function withSuperAdminPage<P extends object>(
  Component: ComponentType<P>
) {
  return function ProtectedPage(props: P) {
    // Middleware handles authentication
    // Just render the component
    return <Component {...props} />
  }
}
