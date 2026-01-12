"use client"

import { useState, useEffect } from "react"
import { Alert, AlertDescription } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { X, Info, ExternalLink } from "lucide-react"
import Link from "next/link"

interface AssignmentNotification {
  id: string
  integrationName: string
  description: string
  assignedAt: Date
  read: boolean
}

export function AssignmentNotificationBanner() {
  const [notifications, setNotifications] = useState<AssignmentNotification[]>([])
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())

  useEffect(() => {
    // In a real implementation, this would fetch from an API
    // For now, we'll check localStorage for recent assignments
    const checkForNewAssignments = () => {
      const recentAssignments = localStorage.getItem("recentIntegrationAssignments")
      if (recentAssignments) {
        try {
          const assignments = JSON.parse(recentAssignments)
          setNotifications(assignments.filter((a: AssignmentNotification) => !a.read))
        } catch (error) {
          console.error("Failed to parse recent assignments:", error)
        }
      }
    }

    checkForNewAssignments()
    
    // Check periodically for new assignments
    const interval = setInterval(checkForNewAssignments, 30000) // Every 30 seconds
    
    return () => clearInterval(interval)
  }, [])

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

  if (visibleNotifications.length === 0) {
    return null
  }

  return (
    <div className="space-y-2 mb-4">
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