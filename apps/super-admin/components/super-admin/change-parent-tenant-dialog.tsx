"use client"

import { useState, useEffect } from "react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Alert, AlertDescription } from "@/components/ui"
import { Loader2, AlertCircle, Building2, ArrowRight } from "lucide-react"
import { useToast } from "@/components/ui"

interface Tenant {
  id: string
  name: string
  type: string
}

interface ChangeParentTenantDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenantId: string
  tenantName: string
  currentParent?: { id: string; name: string } | null
  onSuccess: () => void
}

export function ChangeParentTenantDialog({
  open,
  onOpenChange,
  tenantId,
  tenantName,
  currentParent,
  onSuccess,
}: ChangeParentTenantDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [isLoadingTenants, setIsLoadingTenants] = useState(false)
  const [newParentId, setNewParentId] = useState<string>("")
  const [circularError, setCircularError] = useState<string>("")

  useEffect(() => {
    if (open) {
      loadTenants()
      setNewParentId(currentParent?.id || "none")
      setCircularError("")
    }
  }, [open, currentParent])

  const loadTenants = async () => {
    setIsLoadingTenants(true)
    try {
      const response = await fetch("/api/tenants?pageSize=1000")
      if (response.ok) {
        const data = await response.json()
        // Filter out the current tenant from the list
        setTenants((data.tenants || []).filter((t: Tenant) => t.id !== tenantId))
      }
    } catch (error) {
      console.error("Failed to load tenants:", error)
    } finally {
      setIsLoadingTenants(false)
    }
  }

  const handleSubmit = async () => {
    setCircularError("")
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/tenants/${tenantId}/parent`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentTenantId: newParentId || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        if (error.error?.message?.includes("circular")) {
          setCircularError(error.error.message)
          throw new Error(error.error.message)
        }
        throw new Error(error.error?.message || "Failed to update parent tenant")
      }

      toast({
        title: "Parent updated",
        description: newParentId
          ? "The parent organization has been successfully updated."
          : "The tenant is now independent.",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      if (!circularError) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to update parent tenant",
          variant: "destructive",
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const hasChanges = newParentId !== (currentParent?.id || "none")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Change Parent Organization</DialogTitle>
          <DialogDescription>
            Update the organizational hierarchy for {tenantName}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Current Parent */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Current Parent</Label>
            <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50 border">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                {currentParent ? currentParent.name : "Independent (No Parent)"}
              </span>
            </div>
          </div>

          {/* Arrow */}
          <div className="flex justify-center">
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
          </div>

          {/* New Parent */}
          <div className="space-y-2">
            <Label htmlFor="newParent" className="text-sm font-medium">
              New Parent Organization
            </Label>
            <Select
              value={newParentId || "none"}
              onValueChange={(value: string) => {
                setNewParentId(value === "none" ? "" : value)
                setCircularError("")
              }}
              disabled={isLoadingTenants}
            >
              <SelectTrigger id="newParent">
                <SelectValue placeholder="Select parent organization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Independent (No Parent)</SelectItem>
                {tenants.map((tenant) => (
                  <SelectItem key={tenant.id} value={tenant.id}>
                    {tenant.name} ({tenant.type})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Select a parent organization or choose "Independent" to remove the current parent
            </p>
          </div>

          {/* Circular Relationship Warning */}
          {circularError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{circularError}</AlertDescription>
            </Alert>
          )}

          {/* Confirmation Warning */}
          {hasChanges && !circularError && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Changing the parent organization will affect integration inheritance and
                organizational hierarchy. This action can be reversed.
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || !hasChanges || isLoadingTenants}
            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Update Parent"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

