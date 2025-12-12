"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, ComponentType } from "react"
import { Loader2 } from "lucide-react"

/**
 * Higher-order component to protect super admin pages
 * Redirects to login if not authenticated or not a super admin
 */
export function withSuperAdminPage<P extends object>(
  Component: ComponentType<P>
) {
  return function ProtectedPage(props: P) {
    const { data: session, status } = useSession()
    const router = useRouter()

    useEffect(() => {
      if (status === "loading") return

      if (!session) {
        router.push("/login")
        return
      }

      // Check if user has super admin portal access
      if (session.user?.portal !== "super-admin") {
        router.push("/login")
        return
      }
    }, [session, status, router])

    if (status === "loading") {
      return (
        <div className="flex h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )
    }

    if (!session || session.user?.portal !== "super-admin") {
      return null
    }

    return <Component {...props} />
  }
}
