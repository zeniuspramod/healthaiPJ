"use client"

import { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui"
import { useToast } from "@/components/ui"
import { Loader2 } from "lucide-react"

interface LicenseAssignment {
  id: string
  licenseType: {
    id: string
    name: string
    key: string
    category: string
  }
  quantity: number | null
}

interface UnassignLicenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  assignment: LicenseAssignment | null
  tenantName?: string
  onSuccess: () => void
}

export function UnassignLicenseDialog({
  open,
  onOpenChange,
  assignment,
  tenantName,
  onSuccess,
}: UnassignLicenseDialogProps) {
  const { toast } = useToast()
  const [isUnassigning, setIsUnassigning] = useState(false)

  const handleUnassign = async () => {
    if (!assignment) return

    setIsUnassigning(true)
    try {
      const response = await fetch(`/api/licenses/assignments/${assignment.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to unassign license")
      }

      toast({
        title: "Success",
        description: "License unassigned successfully.",
      })

      onSuccess()
      onOpenChange(false)
    } catch (error) {
      console.error("Error unassigning license:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to unassign license",
        variant: "destructive",
      })
    } finally {
      setIsUnassigning(false)
    }
  }

  if (!assignment) return null

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Unassign License</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-4">
              <p>
                Are you sure you want to unassign the <strong>{assignment.licenseType.name}</strong>{" "}
                license{tenantName ? ` from ${tenantName}` : ""}?
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">License:</span>
                  <span className="font-medium">{assignment.licenseType.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Category:</span>
                  <span className="font-medium">{assignment.licenseType.category}</span>
                </div>
                {assignment.quantity !== null && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantity:</span>
                    <span className="font-medium">{assignment.quantity}</span>
                  </div>
                )}
              </div>
              <p>This action will remove access to this module for the tenant.</p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isUnassigning}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleUnassign}
            disabled={isUnassigning}
            className="bg-red-600 hover:bg-red-700"
          >
            {isUnassigning ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Unassigning...
              </>
            ) : (
              "Unassign License"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

