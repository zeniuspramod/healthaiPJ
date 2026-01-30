"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { ArrowLeft, Loader2, FileText } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import Link from "next/link"
import { useParams } from "next/navigation"
import { usePatient } from "@/lib/hooks/use-patients"
import { EditPatientDialog } from "@/components/patients/edit-patient-dialog"
import { ProfileHeader } from "@/components/patients/profile/profile-header"
import { SocialDeterminantsCard } from "@/components/patients/profile/social-determinants-card"
import { LifestyleCard } from "@/components/patients/profile/lifestyle-card"
import { AIInsightCard } from "@/components/patients/profile/ai-insight-card"
import { ClinicalTimeline } from "@/components/patients/profile/clinical-timeline"
import { CareGapsCard } from "@/components/patients/profile/care-gaps-card"
import { PatientJourneyMap } from "@/components/patients/profile/journey-map"
import { CommunicationHub } from "@/components/patients/profile/communication-hub"
import { PrescriptionsList } from "@/components/patients/profile/prescriptions-list"
import { LabResultsList } from "@/components/patients/profile/lab-results-list"
import { LabOrdersTable } from "@/components/patients/profile/lab-orders-table"
import { AppointmentsTable } from "@/components/patients/profile/appointments-table"
import { SymptomsList } from "@/components/patients/profile/symptoms-list"
import { ConsentsList } from "@/components/patients/profile/consents-list"
import { OutcomesList } from "@/components/patients/profile/outcomes-list"
import { VitalSignsCard } from "@/components/patients/profile/vital-signs-card"
import { LifestyleManager } from "@/components/patients/profile/lifestyle-manager"
import { UpcomingAppointmentsCard } from "@/components/patients/profile/upcoming-appointments-card"
import { EditInsuranceDialog } from "@/components/patients/patient-forms/edit-insurance-dialog"
import { FamilyHistoryCard } from "@/components/patients/profile/family-history-card"
import { CommunicationPreferencesCard } from "@/components/patients/profile/communication-preferences-card"
import { CommunicationHubEnhanced } from "@/components/patients/communication/communication-hub-enhanced"
import { DischargePlanCard } from "@/components/ai/discharge-plan-card"
import { TelehealthRecordingsCard } from "@/components/patients/profile/telehealth-recordings-card"
import { MedicalRecordsTable } from "@/components/patients/profile/medical-records-table"
import { TreatmentPlansTable } from "@/components/patients/profile/treatment-plans-table"
import { SurgeriesTable } from "@/components/patients/profile/surgeries-table"
import { AdmissionsTable } from "@/components/patients/profile/admissions-table"
import { OutpatientVisitsTable } from "@/components/patients/profile/outpatient-visits-table"

export default function PatientDetailPage() {
  const params = useParams()
  const patientId = params.id as string
  const { patient, isLoading, isError, mutate } = usePatient(patientId)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  if (isLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (isError || !patient) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
        <DashboardLayout>
          <div className="text-center py-12">
            <p className="text-red-600">Failed to load patient details. Please try again.</p>
            <Button asChild className="mt-4">
              <Link href="/dashboard/patients">Back to Patients</Link>
            </Button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  const medicalRecords = patient.medicalRecords || []
  const treatmentPlans = patient.treatmentPlans || []
  const surgeries = patient.surgeries || []
  const admissions = patient.admissions || []
  const outpatientVisits = patient.outpatientVisits || []
  const prescriptions = patient.prescriptionOrders || []
  const labOrders = patient.labOrders || []
  const appointments = patient.appointments || []
  const symptomLogs = patient.symptomLogs || []
  const consents = patient.consents || []
  const surveyResponses = patient.surveyResponses || []

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Navigation & Title */}
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" asChild>
              <Link href="/dashboard/patients">
                <ArrowLeft className="h-5 w-5" />
              </Link>
            </Button>
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Patient Command Center</h1>
              <p className="text-muted-foreground">Comprehensive 360° patient view</p>
            </div>
          </div>

          {/* Profile Header */}
          <ProfileHeader patient={patient} onEdit={() => setIsEditDialogOpen(true)} />

          <EditPatientDialog
            patient={patient as unknown as any}
            open={isEditDialogOpen}
            onOpenChange={setIsEditDialogOpen}
            onSuccess={() => mutate()}
            showTrigger={false}
          />

          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList className="grid w-full grid-cols-6 lg:w-[1200px]">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="clinical">Clinical</TabsTrigger>
              <TabsTrigger value="lab-orders">Lab Orders</TabsTrigger>
              <TabsTrigger value="appointments">Appointments</TabsTrigger>
              <TabsTrigger value="communication">Communication</TabsTrigger>
              <TabsTrigger value="admin">Administrative</TabsTrigger>
            </TabsList>

            {/* OVERVIEW TAB */}
            <TabsContent value="overview" className="space-y-8">
              {/* Clinical Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-[#1E3A5F]">{medicalRecords.length}</p>
                      <p className="text-xs text-muted-foreground">Medical Records</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-[#1E3A5F]">{treatmentPlans.length}</p>
                      <p className="text-xs text-muted-foreground">Treatment Plans</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-[#1E3A5F]">{surgeries.length}</p>
                      <p className="text-xs text-muted-foreground">Surgeries</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-[#1E3A5F]">{admissions.length}</p>
                      <p className="text-xs text-muted-foreground">Admissions</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-[#1E3A5F]">{outpatientVisits.length}</p>
                      <p className="text-xs text-muted-foreground">OPD Visits</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Health Metrics Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <VitalSignsCard patient={patient} onRefresh={mutate} />
                </div>
                <div className="space-y-6">
                  <DischargePlanCard patientId={patient.id} />
                  <AIInsightCard patient={patient} />
                </div>
              </div>

              {/* Social & Lifestyle Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SocialDeterminantsCard patientId={patient.id} data={patient.socialDeterminants} />
                <LifestyleManager patientId={patient.id} data={patient.lifestyle} onRefresh={mutate} />
              </div>

              {/* Personal Information Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FamilyHistoryCard familyHistory={patient.familyHistory} patientId={patient.id} onRefresh={mutate} />
                <CommunicationPreferencesCard patient={patient} onRefresh={mutate} />
              </div>

              {/* Care Management Section */}
              <div className="grid grid-cols-1 gap-6">
                <CareGapsCard patient={patient} />
              </div>

              {/* Timeline & Appointments Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <PatientJourneyMap patient={patient} />
                </div>
                <UpcomingAppointmentsCard patientId={patient.id} />
              </div>
            </TabsContent>

            {/* LAB ORDERS TAB */}
            <TabsContent value="lab-orders" className="space-y-6">
              <LabOrdersTable labOrders={labOrders} patientId={patient.id} />
            </TabsContent>

            {/* CLINICAL TAB */}
            <TabsContent value="clinical" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <MedicalRecordsTable medicalRecords={medicalRecords} />
                <TreatmentPlansTable treatmentPlans={treatmentPlans} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <SurgeriesTable surgeries={surgeries} />
                <AdmissionsTable admissions={admissions} />
              </div>
              <OutpatientVisitsTable outpatientVisits={outpatientVisits} />
            </TabsContent>

            {/* RESULTS & REPORTS TAB - Removed, merged into Lab Orders */}

            {/* APPOINTMENTS TAB */}
            <TabsContent value="appointments" className="space-y-6">
              <AppointmentsTable appointments={appointments} patientId={patient.id} />
            </TabsContent>

            {/* COMMUNICATION HUB TAB */}
            <TabsContent value="communication" className="space-y-6">
              <CommunicationHubEnhanced patient={patient} />
            </TabsContent>

            {/* ADMINISTRATIVE TAB */}
            <TabsContent value="admin" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Insurance Information</CardTitle>
                    <EditInsuranceDialog
                      patientId={patient.id}
                      policies={patient.insurancePolicies || []}
                      onSuccess={() => mutate()}
                    />
                  </CardHeader>
                  <CardContent>
                    {patient.insurancePolicies && patient.insurancePolicies.length > 0 ? (
                      patient.insurancePolicies.map((policy: any) => (
                        <div key={policy.id} className="mb-4 last:mb-0">
                          <div className="flex justify-between items-start mb-1">
                            <p className="font-medium">{policy.provider}</p>
                            {policy.isPrimary && <Badge>Primary</Badge>}
                          </div>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p>Policy #: {policy.policyNumber}</p>
                            {policy.groupNumber && <p>Group #: {policy.groupNumber}</p>}
                            {policy.planName && <p>Plan: {policy.planName}</p>}
                            {policy.coverageType && <p>Type: {policy.coverageType}</p>}
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No insurance policies found.</p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Consents</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ConsentsList consents={consents} />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
