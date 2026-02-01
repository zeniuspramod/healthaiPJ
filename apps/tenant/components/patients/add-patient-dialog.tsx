/**
 * Add Patient Dialog Component
 *
 * Purpose: Multi-step form dialog for adding new patients to the system
 *
 * Features:
 * - 6-tab multi-step form (Personal, Medical, Insurance, Documents, Consent, Lifestyle)
 * - Form validation with required fields
 * - Loading and error states
 * - Success feedback with toast notifications
 * - Form reset on successful submission
 *
 * Usage:
 * ```tsx
 * <AddPatientDialog onSuccess={handleRefresh} />
 * ```
 */

"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { UserPlus, Loader2 } from "lucide-react"
import { createPatient } from "@/lib/hooks/use-patients"
import { toast } from "sonner"
import { PersonalInfoForm } from "./patient-forms/personal-info-form"
import { MedicalHistoryForm } from "./patient-forms/medical-history-form"
import { InsuranceForm } from "./patient-forms/insurance-form"
import { DocumentsForm } from "./patient-forms/documents-form"
import { ConsentForm } from "./patient-forms/consent-form"
import { LifestyleForm } from "./patient-forms/lifestyle-form"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Component props interface
 */
interface AddPatientDialogProps {
  /** Callback function called after successful patient creation */
  onSuccess?: () => void
  /** Optional custom trigger element */
  children?: React.ReactNode
}

/**
 * Patient form data interface
 * Represents all fields collected across the multi-step form
 */
interface PatientFormData {
  // Personal Information
  firstName: string
  lastName: string
  dateOfBirth: string
  gender: string
  phone: string
  email: string
  address: string
  city: string
  state: string
  zipCode: string
  country: string
  preferredCommunicationMethod: string
  bloodType: string

  // Emergency Contact
  emergencyContactName: string
  emergencyContactPhone: string
  emergencyContactRelationship: string

  // Medical History
  conditions: any[]
  allergies: any[]
  familyHistory: any[]
  mentalHealthAssessments: any[]

  // Insurance
  insurancePolicies: any[]

  // Documents
  documents: any[]

  // Consent
  consents: any[]

  // Lifestyle
  lifestyle: any
  socialDeterminants: any

  // Care Management
  careGaps: any[]
  journeyStages: any[]
  symptomLogs: any[]
  reminders: any[]
}

/**
 * Tab identifier type
 */
type TabId = "personal" | "medical" | "insurance" | "documents" | "consent" | "lifestyle"

/**
 * Required field definition for validation
 */
interface RequiredField {
  key: keyof PatientFormData
  label: string
  tab: TabId
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION
// ============================================================================

export function AddPatientDialog({ onSuccess, children }: AddPatientDialogProps) {
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT
  // ==========================================================================

  // Dialog state
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Tab navigation state
  const [activeTab, setActiveTab] = useState<TabId>("personal")

  // Form data state
  const [formData, setFormData] = useState<PatientFormData>({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    country: "",
    preferredCommunicationMethod: "",
    bloodType: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
    emergencyContactRelationship: "",
    conditions: [],
    insurancePolicies: [],
    documents: [],
    consents: [],
    lifestyle: {},
    socialDeterminants: {},
    allergies: [],
    familyHistory: [],
    mentalHealthAssessments: [],
    careGaps: [],
    journeyStages: [],
    symptomLogs: [],
    reminders: [],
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
   * Validates required fields and creates patient record
   */
  const handleSubmit = async () => {
    try {
      // Validate required fields
      const requiredFields: RequiredField[] = [
        { key: "firstName", label: "First Name", tab: "personal" },
        { key: "lastName", label: "Last Name", tab: "personal" },
        { key: "dateOfBirth", label: "Date of Birth", tab: "personal" },
        { key: "gender", label: "Gender", tab: "personal" },
        { key: "phone", label: "Phone Number", tab: "personal" },
        { key: "email", label: "Email", tab: "personal" },
        { key: "address", label: "Address", tab: "personal" },
        { key: "emergencyContactName", label: "Emergency Contact Name", tab: "personal" },
        { key: "emergencyContactPhone", label: "Emergency Contact Phone", tab: "personal" },
        { key: "emergencyContactRelationship", label: "Emergency Contact Relationship", tab: "personal" },
      ]

      for (const field of requiredFields) {
        if (!formData[field.key]) {
          toast.error(`${field.label} is required.`)
          setActiveTab(field.tab)
          return
        }
      }

      setIsSubmitting(true)

      // Create patient
      await createPatient(formData as any)

      toast.success("Patient added successfully!")

      // Reset form and close dialog
      handleReset()
      setOpen(false)

      // Trigger success callback
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to add patient"
      toast.error(errorMessage)
      console.error("Add patient error:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  /**
   * Handle tab navigation - Next button
   */
  const handleNext = () => {
    const tabs: TabId[] = ["personal", "medical", "insurance", "documents", "consent", "lifestyle"]
    const currentTabIndex = tabs.indexOf(activeTab)

    if (currentTabIndex < tabs.length - 1) {
      setActiveTab(tabs[currentTabIndex + 1])
    }
  }

  /**
   * Handle tab navigation - Previous button
   */
  const handlePrev = () => {
    const tabs: TabId[] = ["personal", "medical", "insurance", "documents", "consent", "lifestyle"]
    const currentTabIndex = tabs.indexOf(activeTab)

    if (currentTabIndex > 0) {
      setActiveTab(tabs[currentTabIndex - 1])
    }
  }

  /**
   * Handle form reset
   * Resets all form data to initial state
   */
  const handleReset = () => {
    setFormData({
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      country: "",
      preferredCommunicationMethod: "",
      bloodType: "",
      emergencyContactName: "",
      emergencyContactPhone: "",
      emergencyContactRelationship: "",
      conditions: [],
      insurancePolicies: [],
      documents: [],
      consents: [],
      lifestyle: {},
      socialDeterminants: {},
      allergies: [],
      familyHistory: [],
      mentalHealthAssessments: [],
      careGaps: [],
      journeyStages: [],
      symptomLogs: [],
      reminders: [],
    })
    setActiveTab("personal")
  }

  /**
   * Handle dialog close
   */
  const handleCancel = () => {
    setOpen(false)
  }

  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS
  // ==========================================================================

  /**
   * Get current tab index for navigation
   */
  const getCurrentTabIndex = (): number => {
    const tabs: TabId[] = ["personal", "medical", "insurance", "documents", "consent", "lifestyle"]
    return tabs.indexOf(activeTab)
  }

  /**
   * Check if current tab is the last tab
   */
  const isLastTab = (): boolean => {
    return getCurrentTabIndex() === 5
  }

  /**
   * Check if current tab is the first tab
   */
  const isFirstTab = (): boolean => {
    return getCurrentTabIndex() === 0
  }

  // ==========================================================================
  // SECTION 7: RENDER LOGIC
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
            <UserPlus className="mr-2 h-4 w-4" />
            Add New Patient
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Add New Patient</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as TabId)} className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="personal">Personal</TabsTrigger>
            <TabsTrigger value="medical">Medical</TabsTrigger>
            <TabsTrigger value="insurance">Insurance</TabsTrigger>
            <TabsTrigger value="documents">Docs</TabsTrigger>
            <TabsTrigger value="consent">Consent</TabsTrigger>
            <TabsTrigger value="lifestyle">Lifestyle</TabsTrigger>
          </TabsList>

          <div className="mt-6 min-h-[400px]">
            <TabsContent value="personal">
              <PersonalInfoForm formData={formData} setFormData={setFormData} />
            </TabsContent>

            <TabsContent value="medical">
              <MedicalHistoryForm formData={formData} setFormData={setFormData} />
            </TabsContent>

            <TabsContent value="insurance">
              <InsuranceForm formData={formData} setFormData={setFormData} />
            </TabsContent>

            <TabsContent value="documents">
              <DocumentsForm formData={formData} setFormData={setFormData} />
            </TabsContent>

            <TabsContent value="consent">
              <ConsentForm formData={formData} setFormData={setFormData} />
            </TabsContent>

            <TabsContent value="lifestyle">
              <LifestyleForm formData={formData} setFormData={setFormData} />
            </TabsContent>
          </div>
        </Tabs>

        {/* Footer with navigation buttons */}
        <div className="flex justify-between mt-6 pt-4 border-t">
          <Button variant="outline" onClick={handlePrev} disabled={isFirstTab() || isSubmitting}>
            Previous
          </Button>

          <div className="flex gap-3">
            <Button variant="ghost" onClick={handleCancel} disabled={isSubmitting}>
              Cancel
            </Button>

            {isLastTab() ? (
              <Button onClick={handleSubmit} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Patient"
                )}
              </Button>
            ) : (
              <Button onClick={handleNext} className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90" disabled={isSubmitting}>
                Next
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 8: EXPORT
// ============================================================================

export default AddPatientDialog
