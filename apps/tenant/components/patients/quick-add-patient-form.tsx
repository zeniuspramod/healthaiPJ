"use client"

import { useState } from "react"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { UserPlus, X } from "lucide-react"
import { toast } from "sonner"

interface QuickAddPatientFormProps {
  onSuccess?: (patientId: string) => void
  onCancel?: () => void
  onPatientCreated?: () => void
}

export function QuickAddPatientForm({ onSuccess, onCancel, onPatientCreated }: QuickAddPatientFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "male" as "male" | "female" | "other",
    address: "",
    emergencyContactName: "",
    emergencyContactRelationship: "",
    emergencyContactPhone: "",
  })

  const handleSubmit = async () => {
    // Validate required fields
    if (
      !formData.firstName ||
      !formData.lastName ||
      !formData.email ||
      !formData.phone ||
      !formData.dateOfBirth ||
      !formData.address ||
      !formData.emergencyContactName ||
      !formData.emergencyContactRelationship ||
      !formData.emergencyContactPhone
    ) {
      toast.error("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || "Failed to create patient")
      }

      const result = await response.json()
      const createdPatient = result.data

      toast.success("Patient added successfully")

      // Reset form
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        gender: "male",
        address: "",
        emergencyContactName: "",
        emergencyContactRelationship: "",
        emergencyContactPhone: "",
      })

      // Notify parent components
      onPatientCreated?.()
      onSuccess?.(createdPatient.id)
    } catch (error) {
      console.error("Error creating patient:", error)
      toast.error(error instanceof Error ? error.message : "Failed to add patient")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="p-4 space-y-4 max-h-[500px] overflow-y-auto">
      <div className="flex items-center justify-between sticky top-0 bg-white pb-2 border-b">
        <h4 className="font-semibold">Quick Add Patient</h4>
        {onCancel && (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs">First Name *</Label>
            <Input
              placeholder="First name"
              value={formData.firstName}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              disabled={isSubmitting}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Last Name *</Label>
            <Input
              placeholder="Last name"
              value={formData.lastName}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              disabled={isSubmitting}
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Gender *</Label>
          <Select
            value={formData.gender}
            onValueChange={(value: "male" | "female" | "other") => setFormData({ ...formData, gender: value })}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Date of Birth *</Label>
          <Input
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Phone *</Label>
          <Input
            placeholder="+91 9876543210"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Email *</Label>
          <Input
            type="email"
            placeholder="email@example.com"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            disabled={isSubmitting}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Address *</Label>
          <Textarea
            placeholder="Street address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            rows={2}
            disabled={isSubmitting}
          />
        </div>

        <div className="border-t pt-3 mt-3">
          <p className="text-xs font-semibold mb-2">Emergency Contact</p>
          <div className="space-y-2">
            <div className="space-y-1">
              <Label className="text-xs">Contact Name *</Label>
              <Input
                placeholder="Emergency contact name"
                value={formData.emergencyContactName}
                onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Relationship *</Label>
              <Input
                placeholder="e.g., Spouse, Parent, Sibling"
                value={formData.emergencyContactRelationship}
                onChange={(e) => setFormData({ ...formData, emergencyContactRelationship: e.target.value })}
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Contact Phone *</Label>
              <Input
                placeholder="+91 9876543210"
                value={formData.emergencyContactPhone}
                onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                disabled={isSubmitting}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-2 sticky bottom-0 bg-white pt-2 border-t">
        {onCancel && (
          <Button size="sm" variant="outline" onClick={onCancel} disabled={isSubmitting} className="flex-1">
            Cancel
          </Button>
        )}
        <Button size="sm" onClick={handleSubmit} disabled={isSubmitting} className="flex-1">
          <UserPlus className="mr-2 h-4 w-4" />
          {isSubmitting ? "Adding..." : "Add Patient"}
        </Button>
      </div>
    </div>
  )
}
