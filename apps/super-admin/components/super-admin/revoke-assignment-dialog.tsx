"use client"

import { useState } from "react"
import { Button } from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import { Label } from "@/components/ui"
import { Textarea } from "@/components/ui"
import { Loader2, AlertCircle, AlertTriangle, Package, Building2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui"
import { Badge } from "@/components/ui"

interface RevokeAssignmentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: {
    id: string
    template: {
      name: string
      provider: string
      category: string
    }
    tenant: {
      name: string
      type: string
    }
    integrations: Array<{
      id: string
      status: string
    }>
  } | null
  onSuccess?: () => void
}

export function RevokeAssignmentDialog({
  open,
  onOpenChange,
  assignment,
  onSuccess,
}: RevokeAssignmentDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reason, setReason] = useState("")
  const [confirmed, setConfirmed] = useState(false)

  const hasActiveInstances = assignment?.integrations.some(
    (i) => i.status === "active"
  ) || false

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!assignment) return

    if (!reason.trim()) {
      setError("Please provide a reason for revoking this assignment")
      return
    }

    if (hasActiveInstances && !confirmed) {
      setConfirmed(true)
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch(`/api/integration-assignments/${assignment.id}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ reason }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || "Failed to revoke assignment")
      }

      // Success
      onSuccess?.()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke assignment")
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setReason("")
    setConfirmed(false)
    setError(null)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isSubmitting) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  if (!assignment) return null

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-red-600">Revoke Integration Assignment</DialogTitle>
          <DialogDescription>
            This action will remove the integration assignment and may affect the tenant's operations.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Assignment Details */}
          <div className="space-y-4 p-4 border rounded-lg bg-gray-50">
            <div>
              <h4 className="font-medium text-sm mb-3 text-[#1E3A5F]">Assignment Details</h4>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Package className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1E3A5F]">Integration Template</p>
                    <p className="text-sm text-muted-foreground">{assignment.template.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <code className="text-xs bg-white px-1.5 py-0.5 rounded border">
                        {assignment.template.provider}
                      </code>
                      <Badge variant="outline" className="text-xs">
                        {assignment.template.category}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#1E3A5F]">Tenant</p>
                    <p className="text-sm text-muted-foreground">{assignment.tenant.name}</p>
                    <Badge variant="outline" className="text-xs mt-1">
                      {assignment.tenant.type}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Warning for Active Instances */}
          {hasActiveInstances && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-1">Warning: Active Integration Instances</p>
                <p className="text-sm">
                  This assignment has {assignment.integrations.filter(i => i.status === "active").length} active 
                  integration instance{assignment.integrations.filter(i => i.status === "active").length !== 1 ? "s" : ""}. 
                  Revoking this assignment will deactivate {assignment.integrations.filter(i => i.status === "active").length === 1 ? "it" : "them"} 
                  and may disrupt the tenant's operations.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Confirmation Step */}
          {confirmed && hasActiveInstances && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <p className="font-medium mb-1">Confirmation Required</p>
                <p className="text-sm">
                  You are about to revoke an assignment with active instances. 
                  Click "Revoke Assignment" again to confirm this action.
                </p>
              </AlertDescription>
            </Alert>
          )}

          {/* Reason Field */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason for Revocation *
            </Label>
            <Textarea
              id="reason"
              placeholder="Explain why this assignment is being revoked..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              required
            />
            <p className="text-sm text-muted-foreground">
              This reason will be recorded in the audit logs
            </p>
          </div>

          {/* Impact Summary */}
          <div className="p-4 border rounded-lg bg-blue-50">
            <h4 className="font-medium text-sm mb-2 text-blue-900">What will happen:</h4>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li>The assignment record will be deleted</li>
              {assignment.integrations.length > 0 && (
                <li>
                  {assignment.integrations.length} integration instance
                  {assignment.integrations.length !== 1 ? "s" : ""} will be deactivated
                </li>
              )}
              <li>The tenant will no longer see this integration in their list</li>
              <li>The tenant admin will not be able to configure this integration</li>
              <li>An audit log entry will be created with your reason</li>
            </ul>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !reason.trim()}
              variant="destructive"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Revoking...
                </>
              ) : confirmed && hasActiveInstances ? (
                "Confirm Revocation"
              ) : (
                "Revoke Assignment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

