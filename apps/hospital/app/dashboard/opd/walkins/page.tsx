/**
 * OPD Walk-In Registration Page
 * Location: apps/hospital/app/dashboard/opd/walkins/page.tsx
 *
 * Client-side page for registering walk-in patients. Creates an
 * Appointment (bookingSource="walk_in") and a QueueToken with
 * triage-based priority. Uses react-hook-form + zodResolver for
 * validation and the useRegisterWalkIn SWR mutation hook.
 *
 * @route /dashboard/opd/walkins
 * @access Requires authentication
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4
 */

"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@healthai/ui";
import { UserPlus, AlertTriangle } from "lucide-react";
import {
  registerWalkInSchema,
  type RegisterWalkIn,
} from "@/services/opd/queue";
import type { QueueTokenResponse } from "@/services/opd/queue";
import { useRegisterWalkIn } from "@/lib/hooks/use-opd-queue";
import {
  PatientProviderSection,
  ConsultationDepartmentSection,
  ReasonSection,
  PriorityFlagsSection,
} from "./walkin-form-fields";

// =============================================================================
// TYPES
// =============================================================================

/** Result state after successful walk-in registration */
interface RegistrationResult {
  /** Generated display token (e.g., "OPD-001") */
  displayToken: string;
  /** Assigned priority level */
  priority: string;
  /** Estimated wait time in minutes */
  estimatedWaitMinutes: number | null;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Walk-in registration page with form and success feedback
 *
 * Provides a form for registering walk-in patients with patient/provider IDs,
 * consultation type, reason for visit, and priority flags (emergency, senior
 * citizen, pregnant, disabled). On success, displays the generated token number.
 *
 * @component
 *
 * @example
 * ```tsx
 * // Rendered at /dashboard/opd/walkins
 * <OPDWalkinsPage />
 * ```
 */
export default function OPDWalkinsPage(): React.ReactNode {
  const [result, setResult] = useState<RegistrationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { trigger, isMutating } = useRegisterWalkIn();

  const form = useForm<RegisterWalkIn>({
    resolver: zodResolver(registerWalkInSchema) as never,
    defaultValues: {
      patientId: "",
      providerId: "",
      consultationType: "opd",
      departmentId: "",
      reasonForVisit: "",
      isEmergency: false,
      isSeniorCitizen: false,
      isPregnant: false,
      isDisabled: false,
    },
  });

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;

  const consultationType = watch("consultationType");
  const isEmergency = watch("isEmergency");
  const isSeniorCitizen = watch("isSeniorCitizen");
  const isPregnant = watch("isPregnant");
  const isDisabled = watch("isDisabled");

  const onSubmit = useCallback(
    async (data: RegisterWalkIn) => {
      setError(null);
      setResult(null);

      try {
        const token = await trigger(data);
        if (!token) return;

        setResult(buildResult(token));
        reset();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Registration failed");
      }
    },
    [trigger, reset],
  );

  return (
    <div className="container py-6 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Walk-In Registration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <SuccessAlert result={result} />
          <ErrorAlert message={error} />

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <PatientProviderSection register={register} errors={errors} />
            <ConsultationDepartmentSection
              register={register}
              errors={errors}
              setValue={setValue}
              currentValue={consultationType}
            />
            <ReasonSection register={register} errors={errors} />
            <PriorityFlagsSection
              setValue={setValue}
              values={{ isEmergency, isSeniorCitizen, isPregnant, isDisabled }}
            />

            <Button type="submit" className="w-full" disabled={isMutating}>
              <UserPlus className="h-4 w-4 mr-2" />
              {isMutating ? "Registering..." : "Register Walk-In"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Success alert showing the generated token after registration
 *
 * @component
 * @param {{ result: RegistrationResult | null }} props
 */
function SuccessAlert({
  result,
}: {
  result: RegistrationResult | null;
}): React.ReactNode {
  if (!result) return null;

  return (
    <div className="rounded-md border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950">
      <p className="text-sm font-medium text-green-800 dark:text-green-200">
        Walk-in registered successfully!
      </p>
      <p className="mt-1 text-sm text-green-700 dark:text-green-300">
        Token: <span className="font-bold">{result.displayToken}</span>
        {" · "}Priority:{" "}
        <span className="font-semibold">{result.priority}</span>
        {result.estimatedWaitMinutes != null && (
          <>
            {" · "}Est. wait: {result.estimatedWaitMinutes} min
          </>
        )}
      </p>
    </div>
  );
}

/**
 * Error alert for registration failures
 *
 * @component
 * @param {{ message: string | null }} props
 */
function ErrorAlert({ message }: { message: string | null }): React.ReactNode {
  if (!message) return null;

  return (
    <div className="rounded-md border border-destructive/50 bg-destructive/10 p-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-destructive" />
        <p className="text-sm font-medium text-destructive">{message}</p>
      </div>
    </div>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds a RegistrationResult from the API token response
 *
 * @param token - QueueTokenResponse from the walk-in API
 * @returns Simplified result for display
 */
function buildResult(token: QueueTokenResponse): RegistrationResult {
  return {
    displayToken: token.displayToken,
    priority: token.priority,
    estimatedWaitMinutes: token.estimatedWaitMinutes,
  };
}
