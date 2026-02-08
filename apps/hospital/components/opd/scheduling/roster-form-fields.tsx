/**
 * Roster Form Field Components
 * Location: apps/hospital/components/opd/scheduling/roster-form-fields.tsx
 *
 * Extracted field sub-components for the OPD shift configuration form:
 * consultation duration with quick-pick chips, max patients input,
 * buffer time with quick-pick chips, and break window time inputs.
 * Keeps the main roster-form.tsx under the 300-line limit.
 *
 * @module RosterFormFields
 */

"use client";

import { Button, Input, Label } from "@healthai/ui";
import type { UseFormRegister, UseFormSetValue } from "react-hook-form";
import type { ConfigureOpdShift } from "@/services/opd/scheduling";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Quick-pick options for consultation duration in minutes */
const DURATION_OPTIONS = [10, 15, 20, 30, 45, 60] as const;

/** Quick-pick options for buffer time in minutes */
const BUFFER_OPTIONS = [0, 5, 10, 15] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Shared props for field components using react-hook-form */
interface FieldProps {
  /** react-hook-form register function */
  register: UseFormRegister<ConfigureOpdShift>;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Consultation duration field with quick-pick chips
 *
 * @component
 * @param props - Current value, register, setValue, and error message
 */
export function DurationField({
  value,
  register,
  setValue,
  error,
}: FieldProps & {
  value: number;
  setValue: UseFormSetValue<ConfigureOpdShift>;
  error?: string;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label htmlFor="consultationDuration">
        Consultation Duration (minutes)
      </Label>
      <div className="flex flex-wrap gap-2 mb-2">
        {DURATION_OPTIONS.map((mins) => (
          <Button
            key={mins}
            type="button"
            variant={value === mins ? "default" : "outline"}
            size="sm"
            onClick={() => setValue("consultationDuration", mins)}
          >
            {mins} min
          </Button>
        ))}
      </div>
      <Input
        id="consultationDuration"
        type="number"
        {...register("consultationDuration", { valueAsNumber: true })}
        className="w-32"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/**
 * Max patients per shift field
 *
 * @component
 * @param props - Register function and error message
 */
export function MaxPatientsField({
  register,
  error,
}: FieldProps & { error?: string }): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label htmlFor="maxPatients">Maximum Patients</Label>
      <Input
        id="maxPatients"
        type="number"
        {...register("maxPatients", { valueAsNumber: true })}
        className="w-32"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/**
 * Buffer time field with quick-pick chips
 *
 * @component
 * @param props - Current value, register, setValue, and error message
 */
export function BufferField({
  value,
  register,
  setValue,
  error,
}: FieldProps & {
  value: number;
  setValue: UseFormSetValue<ConfigureOpdShift>;
  error?: string;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label htmlFor="bufferTime">Buffer Between Patients (minutes)</Label>
      <div className="flex flex-wrap gap-2 mb-2">
        {BUFFER_OPTIONS.map((mins) => (
          <Button
            key={mins}
            type="button"
            variant={value === mins ? "default" : "outline"}
            size="sm"
            onClick={() => setValue("bufferTime", mins)}
          >
            {mins === 0 ? "None" : `${mins} min`}
          </Button>
        ))}
      </div>
      <Input
        id="bufferTime"
        type="number"
        {...register("bufferTime", { valueAsNumber: true })}
        className="w-32"
      />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

/**
 * Optional break window start/end time fields
 *
 * @component
 * @param props - Register function and error messages for start/end
 */
export function BreakWindowFields({
  register,
  errors,
}: FieldProps & {
  errors: { start?: string; end?: string };
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label>Break Window (optional)</Label>
      <div className="flex items-center gap-3">
        <div className="space-y-1">
          <Label
            htmlFor="breakStartTime"
            className="text-xs text-muted-foreground"
          >
            Start
          </Label>
          <Input
            id="breakStartTime"
            type="time"
            {...register("breakStartTime")}
            className="w-32"
          />
          {errors.start && (
            <p className="text-xs text-destructive">{errors.start}</p>
          )}
        </div>
        <span className="mt-5 text-muted-foreground">to</span>
        <div className="space-y-1">
          <Label
            htmlFor="breakEndTime"
            className="text-xs text-muted-foreground"
          >
            End
          </Label>
          <Input
            id="breakEndTime"
            type="time"
            {...register("breakEndTime")}
            className="w-32"
          />
          {errors.end && (
            <p className="text-xs text-destructive">{errors.end}</p>
          )}
        </div>
      </div>
    </div>
  );
}
