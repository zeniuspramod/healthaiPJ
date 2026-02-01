/**
 * Edit Patient Dialog Component
 *
 * Purpose: Form dialog for editing existing patient information
 *
 * Features:
 * - Pre-populated form with existing patient data
 * - Form validation with required fields
 * - Loading and error states
 * - Success feedback with toast notifications
 * - Controlled and uncontrolled dialog modes
 *
 * Usage:
 * ```tsx
 * <EditPatientDialog
 *   patient={patientData}
 *   onSuccess={handleRefresh}
 * />
 * ```
 *
 * @module EditPatientDialog
 */

"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Edit, Loader2 } from "lucide-react"
import { updatePatient } from "@/lib/hooks/use-patients"
import { toast } from "sonner"
import type { Patient } from "@/lib/types"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Component props interface
 */
interface EditPatientDialogProps {
  /** Patient data to edit */
  patient: Patient
  /** Callback function called after successful update */
  onSuccess?: () => void
  /** Controlled dialog open state */
  open?: boolean
  /** Controlled dialog open state change handler */
  onOpenChange?: (open: boolean) => void
  /** Whether to show the trigger button */
  showTrigger?: boolean
}

/**
 * Patient form data interface
 * Represents editable patient fields
 */
interface PatientFormData {
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: "male" | "female" | "other"
  phone: string
  email: string
  address: string
  city: string
  state: string
  zipCode: string
  country: string
  bloodType: string
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string
  communicationChannel: string
  familyHistory: string // JSON string for editing
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

export function EditPatientDialog({
  patient,
  onSuccess,
  open: controlledOpen,
  onOpenChange,
  showTrigger = true,
}: EditPatientDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // Dialog state (controlled or uncontrolled)
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = onOpenChange || setInternalOpen

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form data state - initialized with patient data
  const [formData, setFormData] = useState<PatientFormData>({
    firstName: patient.firstName,
    lastName: patient.lastName,
    dateOfBirth: new Date(patient.dateOfBirth).toISOString().split("T")[0],
    gender: patient.gender as "male" | "female" | "other",
    phone: patient.phone,
    email: patient.email,
    address: patient.address,
    city: patient.city || "",
    state: patient.state || "",
    zipCode: patient.zipCode || "",
    country: patient.country || "",
    bloodType: patient.bloodType || "",
    emergencyContactName: patient.emergencyContactName,
    emergencyContactPhone: patient.emergencyContactPhone,
    emergencyContactRelationship: patient.emergencyContactRelationship,
    communicationChannel: patient.communicationChannel || "",
    familyHistory: JSON.stringify(patient.familyHistory || []),
  })

  // ==========================================================================
  // SECTION 4: SIDE EFFECTS
  // ==========================================================================

  // No side effects needed for this component

  // ==========================================================================
  // SECTION 5: EVENT HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   * Validates and updates patient record
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      setIsSubmitting(true)

      // Parse family history JSON
      let parsedFamilyHistory = []
      try {
        parsedFamilyHistory = JSON.parse(formData.familyHistory || "[]")
      } catch (error) {
        toast.error("Invalid family history format")
        console.error("Invalid JSON for family history", error)
        return
      }

      // Prepare update data
      const { familyHistory, ...rest } = formData
      const updateData = {
        ...rest,
        dateOfBirth: new Date(formData.dateOfBirth),
        familyHistory: parsedFamilyHistory,
      }

      // Update patient
      await updatePatient(patient.id, updateData)

      toast.success("Patient updated successfully!")
      setOpen(false)

      // Trigger success callback
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to update patient"
      toast.error(errorMessage)
      console.error("Update patient error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  /**
   * Handle form field change
   */
  const handleFieldChange = (field: keyof PatientFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  /**
   * Handle dialog cancel
   */
  const handleCancel = () => {
    setOpen(false)
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  // No helper functions needed for this component

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {showTrigger && (
        <DialogTrigger asChild>
          <Button variant="outline">
            <Edit className="mr-2 h-4 w-4" />
            Edit Patient
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Edit Patient</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-[#1E3A5F]">Personal Information</h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  required
                  value={formData.firstName}
                  onChange={(e) => handleFieldChange("firstName", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  required
                  value={formData.lastName}
                  onChange={(e) => handleFieldChange("lastName", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  required
                  value={formData.dateOfBirth}
                  onChange={(e) => handleFieldChange("dateOfBirth", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">Gender *</Label>
                <Select
                  value={formData.gender}
                  onValueChange={(value) => handleFieldChange("gender", value)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select gender" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  required
                  placeholder="(555) 123-4567"
                  value={formData.phone}
                  onChange={(e) => handleFieldChange("phone", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Street Address *</Label>
              <Input
                id="address"
                required
                value={formData.address}
                onChange={(e) => handleFieldChange("address", e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => handleFieldChange("city", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">State/Province</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => handleFieldChange("state", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="zipCode">Zip/Postal Code</Label>
                <Input
                  id="zipCode"
                  value={formData.zipCode}
                  onChange={(e) => handleFieldChange("zipCode", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => handleFieldChange("country", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bloodType">Blood Type</Label>
              <Select
                value={formData.bloodType}
                onValueChange={(value) => handleFieldChange("bloodType", value)}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select blood type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="A+">A+</SelectItem>
                  <SelectItem value="A-">A-</SelectItem>
                  <SelectItem value="B+">B+</SelectItem>
                  <SelectItem value="B-">B-</SelectItem>
                  <SelectItem value="AB+">AB+</SelectItem>
                  <SelectItem value="AB-">AB-</SelectItem>
                  <SelectItem value="O+">O+</SelectItem>
                  <SelectItem value="O-">O-</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="communicationChannel">Preferred Communication Channel</Label>
              <Select
                value={formData.communicationChannel}
                onValueChange={(value) => handleFieldChange("communicationChannel", value)}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select channel" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="phone">Phone</SelectItem>
                  <SelectItem value="sms">SMS</SelectItem>
                  <SelectItem value="whatsapp">WhatsApp</SelectItem>
                  <SelectItem value="portal">Patient Portal</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Emergency Contact Section */}
          <div className="space-y-4">
            <h3 className="font-semibold text-[#1E3A5F]">Emergency Contact</h3>

            <div className="space-y-2">
              <Label htmlFor="emergencyContactName">Contact Name *</Label>
              <Input
                id="emergencyContactName"
                required
                value={formData.emergencyContactName}
                onChange={(e) => handleFieldChange("emergencyContactName", e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emergencyContactPhone">Contact Phone *</Label>
                <Input
                  id="emergencyContactPhone"
                  type="tel"
                  required
                  value={formData.emergencyContactPhone}
                  onChange={(e) => handleFieldChange("emergencyContactPhone", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="emergencyContactRelationship">Relationship *</Label>
                <Input
                  id="emergencyContactRelationship"
                  required
                  placeholder="e.g., Spouse, Parent"
                  value={formData.emergencyContactRelationship}
                  onChange={(e) => handleFieldChange("emergencyContactRelationship", e.target.value)}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>

            <Button type="submit" className="bg-[#FF6B35] hover:bg-[#FF6B35]/90" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Patient"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default EditPatientDialog
