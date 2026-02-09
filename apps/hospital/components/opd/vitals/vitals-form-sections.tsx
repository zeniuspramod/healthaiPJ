/**
 * Vitals Form Section Components
 * Location: apps/hospital/components/opd/vitals/vitals-form-sections.tsx
 *
 * Reusable sub-components for the vitals entry form: BP quick-pick,
 * temperature adjustments, core vitals, body measurements, glucose,
 * and notes sections. Extracted to keep the main form under 300 lines.
 *
 * @module VitalsFormSections
 */

"use client";

import type { useForm } from "react-hook-form";
import { Button, Input, Label, Badge } from "@healthai/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import {
  Heart,
  Thermometer,
  Wind,
  Droplets,
  Activity,
  Scale,
  Ruler,
} from "lucide-react";
import type { RecordVitals } from "@/services/opd/vitals";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Quick-pick BP presets: [label, systolic, diastolic] */
const BP_PRESETS: Array<[string, number, number]> = [
  ["120/80", 120, 80],
  ["130/85", 130, 85],
  ["140/90", 140, 90],
];

/** Default temperature in Fahrenheit */
export const DEFAULT_TEMPERATURE = 98.6;

/** Temperature adjustment step in Fahrenheit */
const TEMPERATURE_STEP = 0.5;

/** Blood glucose type options */
const GLUCOSE_TYPE_OPTIONS = [
  { value: "fasting", label: "Fasting" },
  { value: "random", label: "Random" },
  { value: "post_prandial", label: "Post-Prandial" },
] as const;

/** Placeholder for "no selection" in glucose type */
const GLUCOSE_TYPE_NONE = "__none__";

// =============================================================================
// SHARED TYPES
// =============================================================================

/** Common props for form section sub-components */
interface SectionProps {
  register: ReturnType<typeof useForm<RecordVitals>>["register"];
  errors: ReturnType<typeof useForm<RecordVitals>>["formState"]["errors"];
}

/** Props for sections that also need setValue */
interface SectionWithSetValueProps extends SectionProps {
  setValue: ReturnType<typeof useForm<RecordVitals>>["setValue"];
}

// =============================================================================
// BP SECTION
// =============================================================================

/**
 * Blood pressure section with quick-pick preset buttons
 *
 * Provides "120/80", "130/85", "140/90" quick-pick buttons that
 * auto-fill both systolic and diastolic fields with one tap.
 *
 * @component
 * @param props - Form register, setValue, and errors
 */
export function BpSection({
  register,
  setValue,
  errors,
}: SectionWithSetValueProps): React.ReactNode {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Heart className="h-4 w-4 text-red-500" />
        <Label className="text-sm font-medium">Blood Pressure</Label>
      </div>
      <div className="flex gap-1.5 mb-2">
        {BP_PRESETS.map(([label, sys, dia]) => (
          <Button
            key={label}
            type="button"
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => {
              setValue("bloodPressureSystolic", sys, { shouldValidate: true });
              setValue("bloodPressureDiastolic", dia, { shouldValidate: true });
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Input
            type="number"
            placeholder="Systolic"
            {...register("bloodPressureSystolic", { valueAsNumber: true })}
          />
          {errors.bloodPressureSystolic && (
            <FieldError message={errors.bloodPressureSystolic.message} />
          )}
        </div>
        <div>
          <Input
            type="number"
            placeholder="Diastolic"
            {...register("bloodPressureDiastolic", { valueAsNumber: true })}
          />
          {errors.bloodPressureDiastolic && (
            <FieldError message={errors.bloodPressureDiastolic.message} />
          )}
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// TEMPERATURE SECTION
// =============================================================================

/**
 * Temperature section with default value and ±0.5 adjustment buttons
 *
 * Defaults to 98.6°F. Provides increment/decrement buttons so the nurse
 * only taps to adjust from normal rather than typing.
 *
 * @component
 * @param props - Form register, setValue, current temperature, and errors
 */
export function TemperatureSection({
  register,
  setValue,
  temperature,
  errors,
}: SectionWithSetValueProps & { temperature?: number }): React.ReactNode {
  const currentTemp = temperature ?? DEFAULT_TEMPERATURE;

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Thermometer className="h-4 w-4 text-orange-500" />
        <Label className="text-sm font-medium">Temperature (°F)</Label>
        <Badge variant="secondary" className="text-xs">
          {currentTemp}°F
        </Badge>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setValue(
              "temperature",
              Number((currentTemp - TEMPERATURE_STEP).toFixed(1)),
              { shouldValidate: true },
            )
          }
        >
          −0.5
        </Button>
        <Input
          type="number"
          step="0.1"
          className="flex-1"
          {...register("temperature", { valueAsNumber: true })}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() =>
            setValue(
              "temperature",
              Number((currentTemp + TEMPERATURE_STEP).toFixed(1)),
              { shouldValidate: true },
            )
          }
        >
          +0.5
        </Button>
      </div>
      {errors.temperature && (
        <FieldError message={errors.temperature.message} />
      )}
    </div>
  );
}

// =============================================================================
// CORE VITALS SECTION
// =============================================================================

/**
 * Core vitals section: heart rate, respiratory rate, SpO2, pain score
 *
 * @component
 * @param props - Form register and errors
 */
export function CoreVitalsSection({
  register,
  errors,
}: SectionProps): React.ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3">
      <VitalField
        icon={<Heart className="h-4 w-4 text-pink-500" />}
        label="Heart Rate (bpm)"
        register={register}
        name="heartRate"
        error={errors.heartRate?.message}
      />
      <VitalField
        icon={<Wind className="h-4 w-4 text-blue-500" />}
        label="Resp. Rate (/min)"
        register={register}
        name="respiratoryRate"
        error={errors.respiratoryRate?.message}
      />
      <VitalField
        icon={<Droplets className="h-4 w-4 text-cyan-500" />}
        label="SpO2 (%)"
        register={register}
        name="oxygenSaturation"
        error={errors.oxygenSaturation?.message}
      />
      <VitalField
        icon={<Activity className="h-4 w-4 text-purple-500" />}
        label="Pain Score (0-10)"
        register={register}
        name="painScore"
        error={errors.painScore?.message}
      />
    </div>
  );
}

// =============================================================================
// BODY MEASUREMENTS SECTION
// =============================================================================

/**
 * Body measurements section: weight and height for BMI auto-calculation
 *
 * @component
 * @param props - Form register and errors
 */
export function BodyMeasurementsSection({
  register,
  errors,
}: SectionProps): React.ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3">
      <VitalField
        icon={<Scale className="h-4 w-4 text-green-500" />}
        label="Weight (kg)"
        register={register}
        name="weight"
        step="0.1"
        error={errors.weight?.message}
      />
      <VitalField
        icon={<Ruler className="h-4 w-4 text-indigo-500" />}
        label="Height (cm)"
        register={register}
        name="height"
        step="0.1"
        error={errors.height?.message}
      />
    </div>
  );
}

// =============================================================================
// GLUCOSE SECTION
// =============================================================================

/**
 * Blood glucose section with type selector (fasting/random/post-prandial)
 *
 * @component
 * @param props - Form register, setValue, and errors
 */
export function GlucoseSection({
  register,
  setValue,
  errors,
}: SectionWithSetValueProps): React.ReactNode {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <Droplets className="h-4 w-4 text-red-400" />
        <Label className="text-sm font-medium">Blood Glucose</Label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Input
            type="number"
            placeholder="mg/dL"
            {...register("bloodGlucose", { valueAsNumber: true })}
          />
          {errors.bloodGlucose && (
            <FieldError message={errors.bloodGlucose.message} />
          )}
        </div>
        <Select
          defaultValue={GLUCOSE_TYPE_NONE}
          onValueChange={(v) =>
            setValue(
              "bloodGlucoseType",
              v === GLUCOSE_TYPE_NONE
                ? undefined
                : (v as "fasting" | "random" | "post_prandial"),
            )
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="Type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={GLUCOSE_TYPE_NONE}>Select type</SelectItem>
            {GLUCOSE_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// =============================================================================
// NOTES SECTION
// =============================================================================

/**
 * Notes text area section for additional observations
 *
 * @component
 * @param props - Form register and errors
 */
export function NotesSection({
  register,
  errors,
}: SectionProps): React.ReactNode {
  return (
    <div>
      <Label className="text-sm font-medium">Notes</Label>
      <textarea
        className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        rows={2}
        maxLength={500}
        placeholder="Additional observations..."
        {...register("notes")}
      />
      {errors.notes && <FieldError message={errors.notes.message} />}
    </div>
  );
}

// =============================================================================
// REUSABLE FIELD COMPONENTS
// =============================================================================

/** Props for the generic VitalField component */
interface VitalFieldProps {
  icon: React.ReactNode;
  label: string;
  register: SectionProps["register"];
  name: keyof RecordVitals;
  step?: string;
  error?: string;
}

/**
 * Reusable vital sign input field with icon and label
 *
 * @component
 * @param {VitalFieldProps} props - Field configuration
 */
function VitalField({
  icon,
  label,
  register,
  name,
  step,
  error,
}: VitalFieldProps): React.ReactNode {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1">
        {icon}
        <Label className="text-xs">{label}</Label>
      </div>
      <Input
        type="number"
        step={step}
        {...register(name, { valueAsNumber: true })}
      />
      {error && <FieldError message={error} />}
    </div>
  );
}

/**
 * Inline field validation error message
 *
 * @component
 * @param props - Error message text
 */
function FieldError({ message }: { message?: string }): React.ReactNode {
  if (!message) return null;
  return <p className="text-xs text-red-500 mt-0.5">{message}</p>;
}
