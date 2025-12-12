"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui"
import { Button } from "@/components/ui"
import { Badge } from "@/components/ui"
import { useToast } from "@/components/ui"
import { Loader2, Plus, Stethoscope, X } from "lucide-react"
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
import { AssignSpecialtyDialog } from "./assign-specialty-dialog"

interface Specialty {
  id: string
  name: string
  description?: string | null
  code?: string | null
}

interface TenantSpecialtiesInfoProps {
  tenantId: string
  tenantName: string
  specialties: Specialty[] | undefined
  isLoading: boolean
  isError: boolean
  onRefresh: () => void
}

export function TenantSpecialtiesInfo({
  tenantId,
  tenantName,
  specialties,
  isLoading,
  isError,
  onRefresh,
}: TenantSpecialtiesInfoProps) {
  const { toast } = useToast()
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false)
  const [removingSpecialty, setRemovingSpecialty] = useState<Specialty | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const handleRemoveSpecialty = async () => {
    if (!removingSpecialty) return

    setIsRemoving(true)
    try {
      const response = await fetch(
        `/api/tenants/${tenantId}/specialties/${removingSpecialty.id}`,
        {
          method: "DELETE",
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to remove specialty")
      }

      toast({
        title: "Success",
        description: "Specialty removed successfully.",
      })

      onRefresh()
      setRemovingSpecialty(null)
    } catch (error) {
      console.error("Error removing specialty:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to remove specialty",
        variant: "destructive",
      })
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[#1E3A5F]">Medical Specialties</CardTitle>
              <CardDescription>Clinical focus areas for this organization</CardDescription>
            </div>
            <Button
              onClick={() => setIsAssignDialogOpen(true)}
              size="sm"
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              disabled={isLoading}
            >
              <Plus className="h-4 w-4 mr-2" />
              Assign Specialty
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-secondary" />
              <span className="ml-2 text-sm text-muted-foreground">Loading specialties...</span>
            </div>
          ) : isError ? (
            <div className="text-center py-8">
              <p className="text-red-600 text-sm mb-4">Failed to load specialties</p>
              <Button variant="outline" size="sm" onClick={onRefresh}>
                Retry
              </Button>
            </div>
          ) : !specialties || specialties.length === 0 ? (
            <div className="text-center py-8">
              <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No specialties assigned</p>
              <p className="text-sm text-muted-foreground mt-1">
                Assign specialties to categorize this tenant's clinical focus
              </p>
              <Button
                onClick={() => setIsAssignDialogOpen(true)}
                variant="outline"
                size="sm"
                className="mt-4"
              >
                <Plus className="h-4 w-4 mr-2" />
                Assign First Specialty
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {specialties.map((specialty) => (
                <Badge
                  key={specialty.id}
                  variant="secondary"
                  className="text-sm py-1.5 px-3 flex items-center gap-2"
                >
                  <Stethoscope className="h-3 w-3" />
                  <span>{specialty.name}</span>
                  <button
                    onClick={() => setRemovingSpecialty(specialty)}
                    className="ml-1 hover:bg-gray-300 rounded-full p-0.5 transition-colors"
                    aria-label={`Remove ${specialty.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assign Specialty Dialog */}
      <AssignSpecialtyDialog
        open={isAssignDialogOpen}
        onOpenChange={setIsAssignDialogOpen}
        tenantId={tenantId}
        tenantName={tenantName}
        assignedSpecialtyIds={specialties?.map((s) => s.id) || []}
        onSuccess={onRefresh}
      />

      {/* Remove Specialty Confirmation Dialog */}
      <AlertDialog
        open={!!removingSpecialty}
        onOpenChange={(open: boolean) => !open && setRemovingSpecialty(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Specialty</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{removingSpecialty?.name}" from {tenantName}?
              <br />
              <br />
              This will remove the specialty association from this tenant.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveSpecialty}
              disabled={isRemoving}
              className="bg-red-600 hover:bg-red-700"
            >
              {isRemoving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Removing...
                </>
              ) : (
                "Remove"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

