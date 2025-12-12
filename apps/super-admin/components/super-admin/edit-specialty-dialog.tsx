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
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Textarea } from "@/components/ui"
import { Switch } from "@/components/ui"
import { Loader2 } from "lucide-react"
import { useToast } from "@/components/ui"

interface Specialty {
  id: string
  name: string
  description: string | null
  code: string | null
  isActive: boolean
}

interface EditSpecialtyDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  specialty: Specialty
  onSuccess: () => void
}

export function EditSpecialtyDialog({
  open,
  onOpenChange,
  specialty,
  onSuccess,
}: EditSpecialtyDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    name: specialty.name,
    description: specialty.description || "",
    code: specialty.code || "",
    isActive: specialty.isActive,
  })

  useEffect(() => {
    if (open) {
      setFormData({
        name: specialty.name,
        description: specialty.description || "",
        code: specialty.code || "",
        isActive: specialty.isActive,
      })
    }
  }, [open, specialty])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/specialties/${specialty.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          description: formData.description || undefined,
          code: formData.code || undefined,
          isActive: formData.isActive,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to update specialty")
      }

      toast({
        title: "Specialty updated",
        description: "The specialty has been successfully updated.",
      })

      onSuccess()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update specialty",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Medical Specialty</DialogTitle>
          <DialogDescription>
            Update the specialty information
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Specialty Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Cardiology"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-code">Specialty Code (Optional)</Label>
              <Input
                id="edit-code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="e.g., CARD-01"
              />
              <p className="text-xs text-muted-foreground">
                ICD-10 or internal specialty code
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Description (Optional)</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the specialty"
                rows={3}
              />
            </div>

            <div className="flex items-center justify-between space-x-2 pt-2 border-t">
              <div className="space-y-0.5">
                <Label htmlFor="edit-active">Active Status</Label>
                <p className="text-xs text-muted-foreground">
                  Inactive specialties cannot be assigned to new tenants
                </p>
              </div>
              <Switch
                id="edit-active"
                checked={formData.isActive}
                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
              />
            </div>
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
              disabled={isSubmitting}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Specialty"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

