/**
 * Vitals Entry Form
 * Location: apps/hospital/components/opd/vitals/vitals-form.tsx
 *
 * Nurse-facing form for recording patient vital signs with quick-pick
 * BP buttons, temperature default/adjustments, blood glucose type selector,
 * and all vital sign fields. Uses react-hook-form + zodResolver.
 *
 * Section sub-components are in vitals-form-sections.tsx to keep
 * this file under the 300-line component limit.
 *
 * @module VitalsForm
 */

"use client";

import { useState, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@healthai/ui";
import { Activity, Save } from "lucide-react";
import {
  recordVitalsSchema,
  type RecordVitals,
  type TriageResult,
} from "@/services/opd/vitals";
import { useRecordVitals } from "@/lib/hooks/use-vitals";
import { TriageAlert } from "./triage-alert";
import {
  DEFAULT_TEMPERATURE,
  BpSection,
  TemperatureSection,
  CoreVitalsSection,
  BodyMeasurementsSection,
  GlucoseSection,
  NotesSection,
} from "./vitals-form-sections";

// =============================================================================
// TYPES
// =============================================================================

/** Props for the VitalsForm component */
interface VitalsFormProps {
  /** Patient ID to record vitals for */
  patientId: string;
  /** Appointment ID to link vitals to */
  appointmentId: string;
  /** Callback after successful vitals recording */
  onSuccess?: (triageResult: TriageResult) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Vitals entry form with quick-pick BP buttons and temperature adjustments
 *
 * Provides all vital sign fields with smart defaults and quick-entry patterns.
 * BP quick-pick buttons auto-fill both systolic and diastolic. Temperature
 * defaults to 98.6°F with ±0.5 increment buttons. Submits via useRecordVitals
 * hook and displays triage alerts on abnormal results.
 *
 * @component
 * @param {VitalsFormProps} props - Patient/appointment IDs and success callback
 *
 * @example
 * ```tsx
 * <VitalsForm
 *   patientId="p1"
 *   appointmentId="a1"
 *   onSuccess={(triage) => console.log(triage.alertFlags)}
 * />
 * ```
 */
export function VitalsForm({
  patientId,
  appointmentId,
  onSuccess,
}: VitalsFormProps): React.ReactNode {
  const [triageResult, setTriageResult] = useState<TriageResult | null>(null);
  const { trigger, isMutating } = useRecordVitals();

  const form = useForm<RecordVitals>({
    resolver: zodResolver(recordVitalsSchema) as never,
    defaultValues: {
      patientId,
      appointmentId,
      temperatureUnit: "F",
      temperature: DEFAULT_TEMPERATURE,
    },
  });

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = form;
  const temperature = watch("temperature");

  const onSubmit = useCallback(
    async (data: RecordVitals) => {
      const result = await trigger(data);
      if (!result) return;

      const triage = buildTriageFromResponse(result);
      setTriageResult(triage);
      onSuccess?.(triage);
    },
    [trigger, onSuccess],
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Record Vitals
        </CardTitle>
      </CardHeader>
      <CardContent>
        {triageResult && (
          <div className="mb-4">
            <TriageAlert triageResult={triageResult} />
          </div>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("patientId")} />
          <input type="hidden" {...register("appointmentId")} />
          <input type="hidden" {...register("temperatureUnit")} />

          <BpSection register={register} setValue={setValue} errors={errors} />
          <TemperatureSection
            register={register}
            setValue={setValue}
            temperature={temperature}
            errors={errors}
          />
          <CoreVitalsSection register={register} errors={errors} />
          <BodyMeasurementsSection register={register} errors={errors} />
          <GlucoseSection
            register={register}
            setValue={setValue}
            errors={errors}
          />
          <NotesSection register={register} errors={errors} />

          <Button type="submit" className="w-full" disabled={isMutating}>
            <Save className="h-4 w-4 mr-2" />
            {isMutating ? "Recording..." : "Record Vitals"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds a TriageResult from the vitals API response
 *
 * @param result - Vitals response from the API
 * @returns TriageResult for display in the alert banner
 */
function buildTriageFromResponse(result: {
  isAbnormal: boolean;
  alertFlags: string[];
}): TriageResult {
  return {
    isAbnormal: result.isAbnormal,
    alertFlags: result.alertFlags,
    recommendedPriority: result.isAbnormal ? "urgent" : "normal",
    alerts: [],
  };
}
