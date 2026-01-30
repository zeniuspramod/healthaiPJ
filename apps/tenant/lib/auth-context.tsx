"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import type { UserRole } from "./types"

interface AuthUser {
  id: string
  email: string
  name: string
  firstName: string
  lastName: string
  role: string
  tenantId: string
  tenantName?: string
  tenantType?: 'hospital' | 'clinic' | 'practice' | 'diagnostic_center'
  capabilities: Record<string, boolean | number>
}

interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (email: string, password: string, role?: UserRole) => Promise<boolean>
  logout: () => void
  hasRole: (roles: UserRole[]) => boolean
  hasLicense: (license: string) => boolean
  getCapability: (key: string) => boolean | number | undefined
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch user session from our Auth Gateway session endpoint
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const response = await fetch('/api/auth/session')
        if (response.ok) {
          const data = await response.json()
          if (data.user) {
            setUser({
              id: data.user.id,
              email: data.user.email,
              name: data.user.name,
              firstName: data.user.firstName,
              lastName: data.user.lastName,
              role: data.user.role,
              tenantId: data.user.tenantId,
              tenantName: data.user.tenantName,
              tenantType: data.user.tenantType,
              capabilities: {}, // TODO: Add capabilities from license data
            })
          } else {
            setUser(null)
          }
        } else {
          setUser(null)
        }
      } catch (error) {
        console.error('Error fetching session:', error)
        setUser(null)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSession()
  }, [])

  const login = async (email: string, password: string, role?: UserRole): Promise<boolean> => {
    // Redirect to Auth Gateway for login
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL
    if (!authGatewayUrl) {
      console.error('NEXT_PUBLIC_AUTH_GATEWAY_URL not configured')
      return false
    }
    const currentUrl = window.location.origin
    const redirectUrl = `${authGatewayUrl}/login?redirect=${encodeURIComponent(currentUrl)}`
    
    window.location.href = redirectUrl
    return true // Will redirect, so this doesn't matter
  }

  const logout = () => {
    // Clear the auth cookie and redirect to Auth Gateway login
    document.cookie = 'auth_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;'
    
    const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL
    if (!authGatewayUrl) {
      console.error('NEXT_PUBLIC_AUTH_GATEWAY_URL not configured')
      return
    }
    window.location.href = `${authGatewayUrl}/login`
  }

  const hasRole = (roles: UserRole[]): boolean => {
    if (!user?.role) return false
    return roles.includes(user.role as UserRole)
  }

  const getCapability = (key: string): boolean | number | undefined => {
    if (!user?.capabilities) return undefined
    return user.capabilities[key]
  }

  const hasLicense = (license: string): boolean => {
    // For now, return true to bypass license checks
    // TODO: Implement proper license checking once tenant config is set up
    return true
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        hasRole,
        hasLicense,
        getCapability,
        isLoading
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
