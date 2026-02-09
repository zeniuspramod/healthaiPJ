/**
 * Roster Form Component
 * Location: apps/hospital/components/opd/scheduling/roster-form.tsx
 *
 * OPD shift configuration form for administrators. Allows setting
 * consultation duration, max patients, buffer time, and optional
 * break window on an existing Shift record. Uses react-hook-form
 * with zodResolver for validation.
 *
 * Field sub-components are in roster-form-fields.tsx to keep
 * this file under the 300-line component limit.
 *
 * @module RosterForm
 */

"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle, Button } from "@healthai/ui";
import { Settings, Save } from "lucide-react";
import {
  configureOpdShiftSchema,
  type ConfigureOpdShift,
  DEFAULT_CONSULTATION_DURATION,
  DEFAULT_BUFFER_TIME,
} from "@/services/opd/scheduling";
import { useConfigureOpdShift } from "@/lib/hooks/use-scheduling";
import {
  DurationField,
  MaxPatientsField,
  BufferField,
  BreakWindowFields,
} from "./roster-form-fields";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default max patients per shift */
const DEFAULT_MAX_PATIENTS = 30;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the RosterForm component */
interface RosterFormProps {
  /** Existing Shift ID to configure OPD fields on */
  shiftId: string;
  /** Callback after successful configuration */
  onSuccess?: () => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * OPD shift configuration form
 *
 * Provides fields for consultation duration, max patients, buffer time,
 * and optional break window. Quick-pick chips for duration and buffer
 * reduce typing. Validates with configureOpdShiftSchema and submits
 * via useConfigureOpdShift mutation hook.
 *
 * @component
 * @param {RosterFormProps} props - Shift ID and success callback
 *
 * @example
 * ```tsx
 * <RosterForm
 *   shiftId="shift_abc"
 *   onSuccess={() => toast({ title: 'Shift configured' })}
 * />
 * ```
 */
export function RosterForm({
  shiftId,
  onSuccess,
}: RosterFormProps): React.ReactNode {
  const { trigger, isMutating } = useConfigureOpdShift();

  const {
    register,
    setValue,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<ConfigureOpdShift>({
    resolver: zodResolver(configureOpdShiftSchema) as never,
    defaultValues: {
      shiftId,
      consultationDuration: DEFAULT_CONSULTATION_DURATION,
      maxPatients: DEFAULT_MAX_PATIENTS,
      bufferTime: DEFAULT_BUFFER_TIME,
    },
  });

  const consultationDuration = watch("consultationDuration");
  const bufferTime = watch("bufferTime");

  const onSubmit = useCallback(
    async (data: ConfigureOpdShift) => {
      await trigger(data);
      onSuccess?.();
    },
    [trigger, onSuccess],
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Configure OPD Shift
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <input type="hidden" {...register("shiftId")} />

          <DurationField
            value={consultationDuration}
            register={register}
            setValue={setValue}
            error={errors.consultationDuration?.message}
          />

          <MaxPatientsField
            register={register}
            error={errors.maxPatients?.message}
          />

          <BufferField
            value={bufferTime}
            register={register}
            setValue={setValue}
            error={errors.bufferTime?.message}
          />

          <BreakWindowFields
            register={register}
            errors={{
              start: errors.breakStartTime?.message,
              end: errors.breakEndTime?.message,
            }}
          />

          <Button type="submit" className="w-full" disabled={isMutating}>
            <Save className="h-4 w-4 mr-2" />
            {isMutating ? "Saving..." : "Save Configuration"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
