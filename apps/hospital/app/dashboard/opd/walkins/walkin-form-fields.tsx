/**
 * Walk-In Form Field Sections
 * Location: apps/hospital/app/dashboard/opd/walkins/walkin-form-fields.tsx
 *
 * Extracted form field sub-components for the walk-in registration form.
 * Keeps the main page component under the 300-line limit.
 *
 * @module WalkInFormFields
 */

"use client";

import type {
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
} from "react-hook-form";
import {
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from "@healthai/ui";
import type { RegisterWalkIn } from "@/services/opd/queue";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Consultation type options for the select dropdown */
const CONSULTATION_TYPE_OPTIONS = [
  { value: "opd", label: "OPD" },
  { value: "emergency", label: "Emergency" },
  { value: "teleconsult", label: "Teleconsult" },
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Shared props for all field section components */
interface FieldSectionProps {
  /** react-hook-form register function */
  register: UseFormRegister<RegisterWalkIn>;
  /** Form validation errors */
  errors: FieldErrors<RegisterWalkIn>;
}

/** Props for the consultation type section (needs setValue for Select) */
interface ConsultationTypeSectionProps extends FieldSectionProps {
  /** react-hook-form setValue function for controlled Select */
  setValue: UseFormSetValue<RegisterWalkIn>;
  /** Current consultation type value */
  currentValue: string;
}

// =============================================================================
// PATIENT & PROVIDER SECTION
// =============================================================================

/**
 * Patient ID and Provider ID input fields
 *
 * @component
 * @param {FieldSectionProps} props - Register function and errors
 */
export function PatientProviderSection({
  register,
  errors,
}: FieldSectionProps): React.ReactNode {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="patientId">Patient ID *</Label>
        <Input
          id="patientId"
          placeholder="Enter patient ID"
          {...register("patientId")}
        />
        {errors.patientId && (
          <p className="text-sm text-destructive">{errors.patientId.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="providerId">Provider ID *</Label>
        <Input
          id="providerId"
          placeholder="Enter provider/doctor ID"
          {...register("providerId")}
        />
        {errors.providerId && (
          <p className="text-sm text-destructive">
            {errors.providerId.message}
          </p>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// CONSULTATION TYPE & DEPARTMENT SECTION
// =============================================================================

/**
 * Consultation type select and optional department ID input
 *
 * @component
 * @param {ConsultationTypeSectionProps} props - Register, errors, setValue, currentValue
 */
export function ConsultationDepartmentSection({
  register,
  errors,
  setValue,
  currentValue,
}: ConsultationTypeSectionProps): React.ReactNode {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label htmlFor="consultationType">Consultation Type</Label>
        <Select
          value={currentValue}
          onValueChange={(val) =>
            setValue(
              "consultationType",
              val as RegisterWalkIn["consultationType"],
              { shouldValidate: true },
            )
          }
        >
          <SelectTrigger id="consultationType">
            <SelectValue placeholder="Select type" />
          </SelectTrigger>
          <SelectContent>
            {CONSULTATION_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.consultationType && (
          <p className="text-sm text-destructive">
            {errors.consultationType.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="departmentId">Department (optional)</Label>
        <Input
          id="departmentId"
          placeholder="Enter department ID"
          {...register("departmentId")}
        />
      </div>
    </div>
  );
}

// =============================================================================
// REASON FOR VISIT SECTION
// =============================================================================

/**
 * Reason for visit textarea field
 *
 * @component
 * @param {FieldSectionProps} props - Register function and errors
 */
export function ReasonSection({
  register,
  errors,
}: FieldSectionProps): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label htmlFor="reasonForVisit">Reason for Visit (optional)</Label>
      <Textarea
        id="reasonForVisit"
        placeholder="Brief reason for the walk-in visit"
        rows={3}
        {...register("reasonForVisit")}
      />
      {errors.reasonForVisit && (
        <p className="text-sm text-destructive">
          {errors.reasonForVisit.message}
        </p>
      )}
    </div>
  );
}

// =============================================================================
// PRIORITY FLAGS SECTION
// =============================================================================

/** Props for the priority flags section (needs setValue for Switch) */
interface PriorityFlagsSectionProps {
  /** react-hook-form setValue function for controlled Switch */
  setValue: UseFormSetValue<RegisterWalkIn>;
  /** Current form values for the toggle states */
  values: {
    isEmergency: boolean;
    isSeniorCitizen: boolean;
    isPregnant: boolean;
    isDisabled: boolean;
  };
}

/**
 * Priority flag toggles: emergency, senior citizen, pregnant, disabled
 *
 * Emergency flag assigns "emergency" priority. Senior citizen, pregnant,
 * and disabled flags assign "urgent" priority with isPriority=true.
 *
 * @component
 * @param {PriorityFlagsSectionProps} props - setValue and current toggle values
 */
export function PriorityFlagsSection({
  setValue,
  values,
}: PriorityFlagsSectionProps): React.ReactNode {
  return (
    <div className="space-y-3 rounded-md border p-4">
      <p className="text-sm font-medium">Priority Flags</p>
      <ToggleRow
        id="isEmergency"
        label="Emergency"
        description="Assigns emergency priority — patient goes to front of queue"
        checked={values.isEmergency}
        onCheckedChange={(v) => setValue("isEmergency", v)}
        variant="destructive"
      />
      <ToggleRow
        id="isSeniorCitizen"
        label="Senior Citizen (60+)"
        description="Assigns urgent priority"
        checked={values.isSeniorCitizen}
        onCheckedChange={(v) => setValue("isSeniorCitizen", v)}
      />
      <ToggleRow
        id="isPregnant"
        label="Pregnant"
        description="Assigns urgent priority"
        checked={values.isPregnant}
        onCheckedChange={(v) => setValue("isPregnant", v)}
      />
      <ToggleRow
        id="isDisabled"
        label="Person with Disability"
        description="Assigns urgent priority"
        checked={values.isDisabled}
        onCheckedChange={(v) => setValue("isDisabled", v)}
      />
    </div>
  );
}

// =============================================================================
// TOGGLE ROW (PRIVATE)
// =============================================================================

/** Props for a single toggle row */
interface ToggleRowProps {
  /** HTML id for the switch */
  id: string;
  /** Display label */
  label: string;
  /** Description text below the label */
  description: string;
  /** Current checked state */
  checked: boolean;
  /** Change handler */
  onCheckedChange: (checked: boolean) => void;
  /** Optional visual variant */
  variant?: "destructive" | "default";
}

/**
 * Single toggle row with label, description, and switch
 *
 * @component
 * @param {ToggleRowProps} props - Toggle configuration
 */
function ToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  variant,
}: ToggleRowProps): React.ReactNode {
  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <Label
          htmlFor={id}
          className={variant === "destructive" ? "text-destructive" : ""}
        >
          {label}
        </Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
