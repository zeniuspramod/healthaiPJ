/**
 * Patient Details Orchestrator
 * Location: apps/hospital/components/patients/patient-details.tsx
 *
 * Main component that loads patient data via SWR and renders
 * all detail section cards (demographics, completeness).
 * Uses split sub-components for each section to stay under 300 lines.
 *
 * @module PatientDetails
 */

"use client";

import { useRouter } from "next/navigation";
import {
  Card,
  CardContent,
  Skeleton,
  Button,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@healthai/ui";
import { AlertCircle, ArrowLeft, Edit } from "lucide-react";
import { usePatient } from "@/lib/hooks/use-patients";
import { DemographicsCard } from "./patient-details-demographics";
import { CompletenessCard } from "./patient-details-completeness";
import { ClinicalTimeline } from "./clinical-timeline";
import { PatientProfileSummary } from "./patient-profile-summary";
import { SocialHistoryForm } from "./social-history-form";
import { DocumentList } from "./document-list";
import { DocumentUpload } from "./document-upload";

// =============================================================================
// TYPES
// =============================================================================

interface PatientDetailsProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Patient details page orchestrator
 *
 * Fetches patient data by ID and renders demographics and completeness cards.
 * Handles loading, error, and not-found states.
 *
 * @component
 * @param {PatientDetailsProps} props - Patient ID to load
 *
 * @example
 * ```tsx
 * <PatientDetails patientId="clx123abc" />
 * ```
 */
export function PatientDetails({ patientId }: PatientDetailsProps) {
  const router = useRouter();
  const { data: patient, error, isLoading } = usePatient(patientId);

  if (isLoading) return <PatientDetailsSkeleton />;
  if (error || !patient) {
    return (
      <PatientDetailsError
        message={error?.message}
        onBack={() => router.back()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <DetailsHeader
        name={`${patient.firstName} ${patient.lastName}`}
        regNumber={patient.registrationNumber}
        onBack={() => router.back()}
        onEdit={() => router.push(`/dashboard/patients/${patientId}/edit`)}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DemographicsCard patient={patient} />
        </div>
        <div>
          <CompletenessCard completeness={patient.profileCompleteness} />
        </div>
      </div>
      <Tabs defaultValue="overview" className="w-full">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
          <TabsTrigger value="social-history">Social History</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4">
          <PatientProfileSummary patientId={patientId} />
        </TabsContent>
        <TabsContent value="timeline" className="mt-4">
          <ClinicalTimeline patientId={patientId} />
        </TabsContent>
        <TabsContent value="social-history" className="mt-4 space-y-6">
          <SocialHistoryForm patientId={patientId} />
        </TabsContent>
        <TabsContent value="documents" className="mt-4 space-y-6">
          <DocumentUpload patientId={patientId} />
          <DocumentList patientId={patientId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Header with patient name, registration number, and action buttons
 *
 * @component
 * @param props - Patient name, reg number, and navigation callbacks
 */
function DetailsHeader({
  name,
  regNumber,
  onBack,
  onEdit,
}: {
  name: string;
  regNumber: string | null;
  onBack: () => void;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-1" /> Back
        </Button>
        <div>
          <h1 className="text-xl font-semibold">{name}</h1>
          {regNumber && (
            <p className="text-sm text-muted-foreground font-mono">
              {regNumber}
            </p>
          )}
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onEdit}>
        <Edit className="h-4 w-4 mr-2" /> Edit
      </Button>
    </div>
  );
}

/**
 * Error state when patient cannot be loaded
 *
 * @component
 * @param props - Error message and back navigation callback
 */
function PatientDetailsError({
  message,
  onBack,
}: {
  message?: string;
  onBack: () => void;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <p className="text-sm text-muted-foreground">
          {message || "Patient not found"}
        </p>
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Go Back
        </Button>
      </CardContent>
    </Card>
  );
}

/**
 * Loading skeleton for patient details
 *
 * @component
 */
export function PatientDetailsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <div className="space-y-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Skeleton className="h-64 w-full" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  );
}
