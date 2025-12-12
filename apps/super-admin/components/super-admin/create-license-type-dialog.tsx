"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Textarea } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Switch } from "@/components/ui"
import { Loader2, Plus } from "lucide-react"
import { useToast } from "@/components/ui"

interface CreateLicenseTypeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function CreateLicenseTypeDialog({
  open,
  onOpenChange,
  onSuccess,
}: CreateLicenseTypeDialogProps) {
  const [formData, setFormData] = useState({
    key: "",
    name: "",
    description: "",
    category: "",
    hasQuantity: false,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.key || !formData.name || !formData.category) {
      toast({
        title: "Validation Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/licenses/catalog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to create license type")
      }

      toast({
        title: "License Type Created",
        description: `Successfully created ${formData.name}`,
      })

      setFormData({
        key: "",
        name: "",
        description: "",
        category: "",
        hasQuantity: false,
      })
      onSuccess()
    } catch (error) {
      console.error("Error creating license type:", error)
      toast({
        title: "Creation Failed",
        description: error instanceof Error ? error.message : "Failed to create license type",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F]">
            <Plus className="h-5 w-5 text-secondary" />
            Create License Type
          </DialogTitle>
          <DialogDescription>
            Add a new license type to the catalog
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="key">License Key *</Label>
            <Input
              id="key"
              value={formData.key}
              onChange={(e) => setFormData({ ...formData, key: e.target.value })}
              placeholder="e.g., inpatient, pharmacy"
              required
            />
            <p className="text-xs text-muted-foreground">
              Unique identifier for the license (lowercase, no spaces)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Display Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Inpatient Management"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe what this license enables..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category *</Label>
            <Select
              value={formData.category}
              onValueChange={(value: string) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger id="category">
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="module">Module</SelectItem>
                <SelectItem value="feature">Feature</SelectItem>
                <SelectItem value="capacity">Capacity</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Module: Core functionality | Feature: Add-on | Capacity: Resource limits
            </p>
          </div>

          <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="hasQuantity">Quantity-based License</Label>
              <p className="text-xs text-muted-foreground">
                Enable if this license has quantity limits (e.g., number of beds, users)
              </p>
            </div>
            <Switch
              id="hasQuantity"
              checked={formData.hasQuantity}
              onCheckedChange={(checked) => setFormData({ ...formData, hasQuantity: checked })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin flex-shrink-0" />
                  <span className="truncate">Creating...</span>
                </>
              ) : (
                <span className="truncate">Create</span>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

