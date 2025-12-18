"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut } from "next-auth/react"
import type { UserRole } from "./types"

interface AuthUser {
  id: string
  email: string
  name: string
  firstName?: string
  lastName?: string
  role: string
  tenantId: string
  patientId?: string // For patient users
}

interface AuthContextType {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (email: string, password: string, tenantId?: string, subdomain?: string) => Promise<boolean>
  logout: () => void
  hasRole: (roles: UserRole[]) => boolean
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Check for existing session on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        const response = await fetch('/api/auth/session')
        const session = await response.json()

        if (session?.user) {
          setUser(session.user)
        }
      } catch (error) {
        console.error('Session check failed:', error)
      } finally {
        setIsLoading(false)
      }
    }

    checkSession()
  }, [])

  const login = async (
    email: string,
    password: string,
    tenantId?: string,
    subdomain?: string
  ): Promise<boolean> => {
    try {
      // Extract subdomain from current URL if not provided
      if (!subdomain && !tenantId) {
        const hostname = window.location.hostname
        const parts = hostname.split('.')
        if (parts.length > 2 && parts[parts.length - 2] === 'patient-portal') {
          subdomain = parts[0]
        }
      }

      const result = await nextAuthSignIn("credentials", {
        email,
        password,
        tenantId,
        subdomain,
        redirect: false,
      })

      if (result?.error) {
        console.error("Login error:", result.error)
        return false
      }

      if (result?.ok) {
        // Fetch the session to get user data
        const response = await fetch('/api/auth/session')
        const session = await response.json()

        if (session?.user) {
          setUser(session.user)
          return true
        }
      }

      return false
    } catch (error) {
      console.error("Login exception:", error)
      return false
    }
  }

  const logout = () => {
    setUser(null)
    nextAuthSignOut({ callbackUrl: "/" })
  }

  const hasRole = (roles: UserRole[]): boolean => {
    if (!user?.role) return false
    return roles.includes(user.role as UserRole)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        login,
        logout,
        hasRole,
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