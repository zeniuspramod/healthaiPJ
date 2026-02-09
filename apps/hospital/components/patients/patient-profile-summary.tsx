/**
 * Patient Profile Summary (360-Degree View)
 * Location: apps/hospital/components/patients/patient-profile-summary.tsx
 *
 * Orchestrator component that aggregates demographics, vitals, insurance,
 * clinical data, social history risk factors, and documents into a unified
 * dashboard. Fetches data via the usePatientProfile SWR hook.
 *
 * @module PatientProfileSummary
 */

"use client";

import { Card, CardContent, Skeleton, Button } from "@healthai/ui";
import { AlertCircle, LayoutDashboard } from "lucide-react";
import { usePatientProfile } from "@/lib/hooks/use-patients";
import { VitalsCard } from "./profile-summary-vitals";
import { InsuranceCard } from "./profile-summary-insurance";
import { ClinicalOverviewCard } from "./profile-summary-clinical";

// =============================================================================
// TYPES
// =============================================================================

interface PatientProfileSummaryProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * 360-degree patient profile summary dashboard
 *
 * Displays vitals, insurance, clinical overview (diagnoses, prescriptions,
 * risk factors), and document counts in a responsive grid layout.
 * Handles loading, error, and empty states.
 *
 * @component
 * @param {PatientProfileSummaryProps} props - Patient ID to load profile for
 *
 * @example
 * ```tsx
 * <PatientProfileSummary patientId="clx123abc" />
 * ```
 */
export function PatientProfileSummary({
  patientId,
}: PatientProfileSummaryProps) {
  const { data: profile, error, isLoading } = usePatientProfile(patientId);

  if (isLoading) return <ProfileSummarySkeleton />;
  if (error || !profile)
    return <ProfileSummaryError message={error?.message} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <LayoutDashboard className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-lg font-semibold">360° Profile Summary</h2>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <VitalsCard vitals={profile.latestVitals} />
        <InsuranceCard policies={profile.insurancePolicies} />
      </div>
      <ClinicalOverviewCard
        diagnoses={profile.recentDiagnoses}
        prescriptions={profile.recentPrescriptions}
        riskFactors={profile.socialHistoryRiskFactors}
      />
    </div>
  );
}

// =============================================================================
// STATE COMPONENTS
// =============================================================================

/**
 * Loading skeleton for the profile summary
 *
 * @component
 */
function ProfileSummarySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-6 w-56" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

/**
 * Error state when profile summary cannot be loaded
 *
 * @component
 * @param props - Optional error message
 */
function ProfileSummaryError({ message }: { message?: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center p-8 space-y-3">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <p className="text-sm text-muted-foreground">
          {message ?? "Failed to load profile summary"}
        </p>
      </CardContent>
    </Card>
  );
}
