/**
 * Registration Step: Medical Information
 * Location: apps/hospital/components/patients/registration-step-medical.tsx
 *
 * Step 2 of the patient registration wizard.
 * Collects allergies, chronic conditions, current medications,
 * blood group, marital status, and Aadhaar/ABHA IDs.
 * Only shown in comprehensive registration mode.
 *
 * @module RegistrationStepMedical
 */

"use client";

import {
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { BLOOD_GROUPS, type StepProps } from "./registration-types";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Marital status options */
const MARITAL_STATUS_OPTIONS = [
  { value: "single", label: "Single" },
  { value: "married", label: "Married" },
  { value: "divorced", label: "Divorced" },
  { value: "widowed", label: "Widowed" },
] as const;

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Medical information step for patient registration
 *
 * Collects clinical and identity data needed for comprehensive
 * registration (IPD admission, insurance claims).
 *
 * @component
 * @param {StepProps} props - Form instance and registration mode
 */
export function RegistrationStepMedical({ form }: StepProps) {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-6">
      <ClinicalSection register={register} />
      <IdentitySection register={register} errors={errors} />
      <PersonalSection setValue={setValue} watch={watch} />
    </div>
  );
}

// =============================================================================
// SUB-SECTIONS
// =============================================================================

/** Props for sub-section components */
interface SectionProps {
  register?: StepProps["form"]["register"];
  errors?: StepProps["form"]["formState"]["errors"];
  setValue?: StepProps["form"]["setValue"];
  watch?: StepProps["form"]["watch"];
}

/**
 * Clinical data section (allergies, conditions, medications)
 *
 * @component
 * @param {SectionProps} props - Form register
 */
function ClinicalSection({ register }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Clinical Information
      </h3>
      <div className="space-y-2">
        <Label htmlFor="allergies">Known Allergies</Label>
        <Textarea
          id="allergies"
          {...register?.("allergies")}
          placeholder="e.g., Penicillin, Sulfa drugs, Peanuts"
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="chronicConditions">Chronic Conditions</Label>
        <Textarea
          id="chronicConditions"
          {...register?.("chronicConditions")}
          placeholder="e.g., Diabetes Type 2, Hypertension"
          rows={2}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="currentMedications">Current Medications</Label>
        <Textarea
          id="currentMedications"
          {...register?.("currentMedications")}
          placeholder="e.g., Metformin 500mg twice daily"
          rows={2}
        />
      </div>
    </div>
  );
}

/**
 * Identity documents section (Aadhaar, ABHA)
 *
 * @component
 * @param {SectionProps} props - Form register and errors
 */
function IdentitySection({ register, errors }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Identity Documents
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="aadhaarNumber">Aadhaar Number</Label>
          <Input
            id="aadhaarNumber"
            {...register?.("aadhaarNumber")}
            placeholder="12-digit Aadhaar number"
            maxLength={12}
            aria-invalid={!!errors?.aadhaarNumber}
          />
          {errors?.aadhaarNumber && (
            <p className="text-sm text-destructive">
              {errors.aadhaarNumber.message}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            Encrypted at rest per UIDAI guidelines
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="abhaId">ABHA ID</Label>
          <Input
            id="abhaId"
            {...register?.("abhaId")}
            placeholder="14-digit ABHA ID"
            maxLength={14}
            aria-invalid={!!errors?.abhaId}
          />
          {errors?.abhaId && (
            <p className="text-sm text-destructive">{errors.abhaId.message}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Personal details section (blood group, marital status)
 *
 * @component
 * @param {SectionProps} props - Form setValue and watch
 */
function PersonalSection({ setValue, watch }: SectionProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground">
        Personal Details
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Blood Group</Label>
          <Select
            value={watch?.("bloodGroup") ?? ""}
            onValueChange={(v) => setValue?.("bloodGroup", v)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select blood group" />
            </SelectTrigger>
            <SelectContent>
              {BLOOD_GROUPS.map((bg) => (
                <SelectItem key={bg} value={bg}>
                  {bg}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Marital Status</Label>
          <Select
            value={watch?.("maritalStatus") ?? ""}
            onValueChange={(v) =>
              setValue?.(
                "maritalStatus",
                v as "single" | "married" | "divorced" | "widowed",
              )
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select status" />
            </SelectTrigger>
            <SelectContent>
              {MARITAL_STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
