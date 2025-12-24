"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut, useSession } from "next-auth/react"
import type { UserRole } from "./types"

interface AuthUser {
  id: string
  email: string
  name: string
  firstName: string
  lastName: string
  role: string
  tenantId: string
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
  const { data: session, status } = useSession()
  const [user, setUser] = useState<AuthUser | null>(null)
  const isLoading = status === "loading"

  // Sync NextAuth session with custom auth state
  useEffect(() => {
    if (session?.user) {
      setUser({
        id: session.user.id as string,
        email: session.user.email as string,
        name: session.user.name as string,
        firstName: (session.user as any).firstName as string,
        lastName: (session.user as any).lastName as string,
        role: (session.user as any).role as string,
        tenantId: (session.user as any).tenantId as string,
        tenantType: (session.user as any).tenantType as any,
        capabilities: (session.user as any).capabilities || {},
      })
    } else {
      setUser(null)
    }
  }, [session])

  const login = async (email: string, password: string, role?: UserRole): Promise<boolean> => {
    try {
      const result = await nextAuthSignIn("credentials", {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        console.error("Login error:", result.error)
        return false
      }

      // NextAuth session will be updated automatically via useSession hook
      return result?.ok || false
    } catch (error) {
      console.error("Login exception:", error)
      return false
    }
  }

  const logout = () => {
    // NextAuth will handle session cleanup automatically
    nextAuthSignOut({ callbackUrl: "/" })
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
    const cap = getCapability(license)
    return cap === true || (typeof cap === 'number' && cap > 0)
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
