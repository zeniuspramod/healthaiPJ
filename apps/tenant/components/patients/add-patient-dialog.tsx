import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { UserPlus, Loader2 } from "lucide-react"
import { createPatient } from "@/lib/hooks/use-patients"
import { toast } from "sonner"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { PersonalInfoForm } from "./patient-forms/personal-info-form"
import { MedicalHistoryForm } from "./patient-forms/medical-history-form"
import { InsuranceForm } from "./patient-forms/insurance-form"
import { DocumentsForm } from "./patient-forms/documents-form"
import { ConsentForm } from "./patient-forms/consent-form"
import { LifestyleForm } from "./patient-forms/lifestyle-form"

export function AddPatientDialog({ onSuccess }: { onSuccess?: () => void }) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState("personal")

  const [formData, setFormData] = useState({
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
    reminders: []
  })

  // Validation
  const handleSubmit = async () => {
    const requiredFields = [
      { key: 'firstName', label: 'First Name', tab: 'personal' },
      { key: 'lastName', label: 'Last Name', tab: 'personal' },
      { key: 'dateOfBirth', label: 'Date of Birth', tab: 'personal' },
      { key: 'gender', label: 'Gender', tab: 'personal' },
      { key: 'phone', label: 'Phone Number', tab: 'personal' },
      { key: 'email', label: 'Email', tab: 'personal' },
      { key: 'address', label: 'Address', tab: 'personal' },
      { key: 'emergencyContactName', label: 'Emergency Contact Name', tab: 'personal' },
      { key: 'emergencyContactPhone', label: 'Emergency Contact Phone', tab: 'personal' },
      { key: 'emergencyContactRelationship', label: 'Emergency Contact Relationship', tab: 'personal' },
    ]

    for (const field of requiredFields) {
      if (!formData[field.key as keyof typeof formData]) {
        toast.error(`${field.label} is required.`)
        setActiveTab(field.tab)
        return
      }
    }

    setIsSubmitting(true)

    try {
      await createPatient(formData as any)

      toast.success("Patient added successfully!")
      setOpen(false)

      // Reset form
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
        reminders: []
      })
      setActiveTab("personal")

      // Refresh the patient list
      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add patient")
    } finally {
      setIsSubmitting(false)
    }
  }

  const tabs = ['personal', 'medical', 'insurance', 'documents', 'consent', 'lifestyle']
  const currentTabIndex = tabs.indexOf(activeTab)

  const handleNext = () => {
    if (currentTabIndex < tabs.length - 1) {
      setActiveTab(tabs[currentTabIndex + 1])
    }
  }

  const handlePrev = () => {
    if (currentTabIndex > 0) {
      setActiveTab(tabs[currentTabIndex - 1])
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Patient
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">Add New Patient</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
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

        <div className="flex justify-between mt-6 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={currentTabIndex === 0 || isSubmitting}
          >
            Previous
          </Button>

          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>

            {currentTabIndex < tabs.length - 1 ? (
              <Button onClick={handleNext} className="bg-[#1E3A5F] hover:bg-[#1E3A5F]/90">
                Next
              </Button>
            ) : (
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
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
