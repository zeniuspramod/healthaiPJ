"use client"

import { useState, useEffect } from "react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { X, Info, ExternalLink, AlertCircle } from "lucide-react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { IntegrationConfigService } from "@/lib/services/integration-config-service"

interface AssignmentNotification {
  id: string
  integrationName: string
  description: string
  assignedAt: Date
  read: boolean
}

export function AssignmentNotificationBanner() {
  const { data: session } = useSession()
  const [notifications, setNotifications] = useState<AssignmentNotification[]>([])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [cacheWarning, setCacheWarning] = useState<string | null>(null)

  useEffect(() => {
    if (!session?.user?.tenantId) return

    const checkForNewAssignments = async () => {
      try {
        // Check if integration cache is stale and show warning
        const isStale = IntegrationConfigService.isCacheStale(session.user.tenantId)
        const cacheAge = IntegrationConfigService.getCacheAge(session.user.tenantId)
        
        if (isStale && cacheAge && cacheAge > 5) {
          const minutes = Math.floor(cacheAge / 1000 / 60)
          setCacheWarning(`Integration data is ${minutes} minutes old. Some features may not reflect recent changes.`)
        } else {
          setCacheWarning(null)
        }

        // Get cached integrations to check for recent assignments
        const cachedIntegrations = IntegrationConfigService.getCachedIntegrations(session.user.tenantId)
        
        // For now, we'll still check localStorage for recent assignments
        // In a real implementation, this would be replaced with API calls
        const recentAssignments = localStorage.getItem("recentIntegrationAssignments")
        if (recentAssignments) {
          try {
            const assignments = JSON.parse(recentAssignments)
            setNotifications(assignments.filter((a: AssignmentNotification) => !a.read))
          } catch (error) {
            console.error("Failed to parse recent assignments:", error)
          }
        }
      } catch (error) {
        console.error("Failed to check integration assignments:", error)
      }
    }

    checkForNewAssignments()
    
    // Check periodically for new assignments
    const interval = setInterval(checkForNewAssignments, 30000) // Every 30 seconds
    
    return () => clearInterval(interval)
  }, [session?.user?.tenantId])

  const handleDismiss = (notificationId: string) => {
    setDismissed(prev => new Set(prev).add(notificationId))
    
    // Mark as read in localStorage
    const recentAssignments = localStorage.getItem("recentIntegrationAssignments")
    if (recentAssignments) {
      try {
        const assignments = JSON.parse(recentAssignments)
        const updated = assignments.map((a: AssignmentNotification) =>
          a.id === notificationId ? { ...a, read: true } : a
        )
        localStorage.setItem("recentIntegrationAssignments", JSON.stringify(updated))
      } catch (error) {
        console.error("Failed to update assignments:", error)
      }
    }
  }

  const visibleNotifications = notifications.filter(n => !dismissed.has(n.id))

  if (visibleNotifications.length === 0 && !cacheWarning) {
    return null
  }

  return (
    <div className="space-y-2 mb-4">
      {/* Cache warning banner */}
      {cacheWarning && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <AlertCircle className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="text-sm text-yellow-800">{cacheWarning}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-yellow-600 hover:text-yellow-700 hover:bg-yellow-100"
              onClick={() => setCacheWarning(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertDescription>
        </Alert>
      )}
      
      {/* Integration assignment notifications */}
      {visibleNotifications.map((notification) => (
        <Alert key={notification.id} className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertDescription className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-900">
                New Integration Available: {notification.integrationName}
              </p>
              <p className="text-sm text-blue-800 mt-1">
                {notification.description}
              </p>
              <Link
                href="/dashboard/integrations?tab=available"
                className="text-sm text-blue-600 hover:text-blue-700 underline mt-2 inline-flex items-center gap-1"
              >
                Configure now
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-100"
              onClick={() => handleDismiss(notification.id)}
            >
              <X className="h-4 w-4" />
            </Button>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  )
}