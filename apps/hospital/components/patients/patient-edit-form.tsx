/**
 * Patient Edit Form
 * Location: apps/hospital/components/patients/patient-edit-form.tsx
 *
 * Loads existing patient data via SWR and renders an editable form
 * using react-hook-form with Zod validation from the update contract.
 * Submits partial updates via PUT /api/v1/patients/:id.
 *
 * @module PatientEditForm
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, Button, Skeleton } from "@healthai/ui";
import { ArrowLeft, Save, AlertCircle } from "lucide-react";
import { usePatient, useUpdatePatient } from "@/lib/hooks/use-patients";
import {
  updatePatientRequestSchema,
  type UpdatePatientRequest,
  type PatientResponse,
} from "@/services/patients/patient.contract";
import {
  PersonalDetailsSection,
  ContactDetailsSection,
  AddressSection,
  MedicalSection,
} from "./patient-edit-sections";

// =============================================================================
// TYPES
// =============================================================================

interface PatientEditFormProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Patient edit form with prefilled data from the current patient record
 *
 * Fetches patient via SWR, prefills react-hook-form, and submits
 * partial updates. Navigates back to patient detail on success.
 *
 * @component
 * @param {PatientEditFormProps} props - Patient ID to edit
 *
 * @example
 * ```tsx
 * <PatientEditForm patientId="clx123abc" />
 * ```
 */
export function PatientEditForm({ patientId }: PatientEditFormProps) {
  const router = useRouter();
  const { data: patient, isLoading, error } = usePatient(patientId);
  const { trigger: updatePatient, isMutating } = useUpdatePatient(patientId);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<UpdatePatientRequest>({
    resolver: zodResolver(updatePatientRequestSchema),
    values: patient ? buildFormValues(patient) : undefined,
  });

  if (isLoading) return <EditFormSkeleton />;
  if (error || !patient) {
    return (
      <EditFormError message={error?.message} onBack={() => router.back()} />
    );
  }

  const onSubmit = async (data: UpdatePatientRequest) => {
    setSubmitError(null);
    try {
      await updatePatient(data);
      router.push(`/dashboard/patients/${patientId}`);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to update patient",
      );
    }
  };

  return (
    <div className="space-y-6">
      <EditHeader
        name={`${patient.firstName} ${patient.lastName}`}
        onBack={() => router.back()}
      />
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <PersonalDetailsSection form={form} />
        <ContactDetailsSection form={form} />
        <AddressSection form={form} />
        <MedicalSection form={form} />
        {submitError && (
          <p className="text-sm text-destructive">{submitError}</p>
        )}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isMutating}>
            <Save className="h-4 w-4 mr-1" />
            {isMutating ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Converts patient response data to form default values
 *
 * @param patient - Current patient response from API
 * @returns Form values with nulls converted to undefined
 */
function buildFormValues(patient: PatientResponse): UpdatePatientRequest {
  return {
    firstName: patient.firstName,
    lastName: patient.lastName,
    middleName: patient.middleName ?? undefined,
    dateOfBirth: patient.dateOfBirth,
    gender: patient.gender,
    bloodGroup: patient.bloodGroup ?? undefined,
    maritalStatus:
      (patient.maritalStatus as UpdatePatientRequest["maritalStatus"]) ??
      undefined,
    phone: patient.phone,
    alternatePhone: patient.alternatePhone ?? undefined,
    email: patient.email ?? undefined,
    whatsappNumber: patient.whatsappNumber ?? undefined,
    address: patient.address,
    city: patient.city,
    state: patient.state,
    pincode: patient.pincode,
    country: patient.country,
    allowWhatsApp: patient.allowWhatsApp,
    allowSMS: patient.allowSMS,
    allowEmail: patient.allowEmail,
    allergies: patient.allergies ?? undefined,
    chronicConditions: patient.chronicConditions ?? undefined,
    currentMedications: patient.currentMedications ?? undefined,
    patientType: patient.patientType as UpdatePatientRequest["patientType"],
    abhaId: patient.abhaId ?? undefined,
    abhaAddress: patient.abhaAddress ?? undefined,
  };
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Header with patient name and back button
 *
 * @component
 * @param props - Patient name and back navigation callback
 */
function EditHeader({ name, onBack }: { name: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-1" /> Back
      </Button>
      <div>
        <h1 className="text-xl font-semibold">Edit Patient</h1>
        <p className="text-sm text-muted-foreground">{name}</p>
      </div>
    </div>
  );
}

/**
 * Error state when patient cannot be loaded for editing
 *
 * @component
 * @param props - Error message and back navigation callback
 */
function EditFormError({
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
 * Loading skeleton for the edit form
 *
 * @component
 */
function EditFormSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <div className="space-y-1">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <Skeleton key={i} className="h-48 w-full" />
      ))}
    </div>
  );
}
