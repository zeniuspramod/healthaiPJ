"use client"

import type React from "react"

import { useAuth } from "@/lib/auth-context"
import type { UserRole } from "@/lib/types"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, hasRole, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Wait for auth state to finish loading before making any routing decisions
    if (isLoading) return

    if (!isAuthenticated) {
      router.push("/login")
      return
    }

    if (allowedRoles && !hasRole(allowedRoles)) {
      router.push("/unauthorized")
    }
  }, [isAuthenticated, hasRole, allowedRoles, router, isLoading])

  // While auth state is loading, don't render protected content or redirect
  if (isLoading) {
    return null
  }

  if (!isAuthenticated) {
    return null
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    return null
  }

  return <>{children}</>
}
