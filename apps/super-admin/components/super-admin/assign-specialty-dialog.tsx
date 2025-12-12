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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Label } from "@/components/ui"
import { useToast } from "@/components/ui"
import { Loader2, Stethoscope } from "lucide-react"

interface Specialty {
  id: string
  name: string
  description: string | null
  code: string | null
  isActive: boolean
}

interface AssignSpecialtyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenantId: string
  tenantName: string
  assignedSpecialtyIds: string[]
  onSuccess: () => void
}

export function AssignSpecialtyDialog({
  open,
  onOpenChange,
  tenantId,
  tenantName,
  assignedSpecialtyIds,
  onSuccess,
}: AssignSpecialtyDialogProps) {
  const { toast } = useToast()
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [isLoadingSpecialties, setIsLoadingSpecialties] = useState(false)
  const [specialtiesError, setSpecialtiesError] = useState<string | null>(null)
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Fetch specialties when dialog opens
  useEffect(() => {
    if (open) {
      fetchSpecialties()
    }
  }, [open])

  const fetchSpecialties = async () => {
    setIsLoadingSpecialties(true)
    setSpecialtiesError(null)
    try {
      const response = await fetch("/api/specialties")
      if (!response.ok) {
        throw new Error("Failed to fetch specialties")
      }
      const data = await response.json()
      setSpecialties(data)
    } catch (error) {
      console.error("Error fetching specialties:", error)
      setSpecialtiesError(
        error instanceof Error ? error.message : "Failed to load specialties"
      )
      toast({
        title: "Error",
        description: "Failed to load specialties. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoadingSpecialties(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedSpecialtyId) {
      toast({
        title: "Validation Error",
        description: "Please select a specialty to assign.",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/tenants/${tenantId}/specialties`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          specialtyId: selectedSpecialtyId,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to assign specialty")
      }

      toast({
        title: "Success",
        description: "Specialty assigned successfully.",
      })

      onSuccess()
      onOpenChange(false)
      setSelectedSpecialtyId("")
    } catch (error) {
      console.error("Error assigning specialty:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to assign specialty",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filter out already assigned specialties and inactive ones
  const availableSpecialties = specialties.filter(
    (s) => s.isActive && !assignedSpecialtyIds.includes(s.id)
  )

  const selectedSpecialty = specialties.find((s) => s.id === selectedSpecialtyId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Assign Specialty</DialogTitle>
          <DialogDescription>
            Assign a medical specialty to {tenantName}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {isLoadingSpecialties ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-secondary" />
                <span className="ml-2 text-sm text-muted-foreground">
                  Loading specialties...
                </span>
              </div>
            ) : specialtiesError ? (
              <div className="text-center py-8">
                <p className="text-red-600 text-sm">{specialtiesError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={fetchSpecialties}
                  className="mt-4"
                >
                  Retry
                </Button>
              </div>
            ) : availableSpecialties.length === 0 ? (
              <div className="text-center py-8">
                <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No specialties available</p>
                <p className="text-sm text-muted-foreground mt-1">
                  All active specialties are already assigned to this tenant
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="specialty">Specialty</Label>
                  <Select
                    value={selectedSpecialtyId}
                    onValueChange={setSelectedSpecialtyId}
                  >
                    <SelectTrigger id="specialty">
                      <SelectValue placeholder="Select a specialty" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSpecialties.map((specialty) => (
                        <SelectItem key={specialty.id} value={specialty.id}>
                          <div className="flex items-center gap-2">
                            <span>{specialty.name}</span>
                            {specialty.code && (
                              <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">
                                {specialty.code}
                              </code>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedSpecialty && selectedSpecialty.description && (
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-sm text-muted-foreground">
                      {selectedSpecialty.description}
                    </p>
                  </div>
                )}
              </>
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
              type="submit"
              disabled={
                isSubmitting ||
                isLoadingSpecialties ||
                !selectedSpecialtyId ||
                availableSpecialties.length === 0
              }
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Assigning...
                </>
              ) : (
                "Assign Specialty"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

