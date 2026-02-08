/**
 * Referral Form Component
 * Location: apps/hospital/components/opd/referral/referral-form.tsx
 *
 * Referral creation form with department quick-pick for internal referrals
 * and facility name entry for external referrals. Uses react-hook-form
 * with zodResolver for validation and the useCreateReferral SWR mutation.
 *
 * @module ReferralForm
 *
 * Requirements: 8.1, 8.2, 8.5
 */

"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Input,
  Label,
  Textarea,
} from "@healthai/ui";
import { ArrowRightLeft } from "lucide-react";
import {
  createReferralSchema,
  type CreateReferral,
} from "@/services/opd/referral";
import { useCreateReferral } from "@/lib/hooks/use-referrals";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Quick-pick specialty options for internal referrals */
const SPECIALTY_QUICK_PICKS = [
  "Cardiology",
  "Neurology",
  "Orthopedics",
  "ENT",
  "Ophthalmology",
  "Dermatology",
  "Gastroenterology",
  "Pulmonology",
] as const;

/** Urgency level options */
const URGENCY_OPTIONS = [
  { label: "Routine", value: "routine" },
  { label: "Urgent", value: "urgent" },
  { label: "Emergency", value: "emergency" },
] as const;

/** Referral type options */
const REFERRAL_TYPE_OPTIONS = [
  { label: "Internal (Department)", value: "internal" },
  { label: "External (Facility)", value: "external" },
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Props for the ReferralForm component */
interface ReferralFormProps {
  /** ID of the originating appointment */
  appointmentId: string;
  /** Optional callback invoked after successful referral creation */
  onSuccess?: () => void;
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Quick-pick specialty buttons for internal referrals
 *
 * @component
 * @param props - Quick-pick props
 * @param props.onSelect - Callback with the selected specialty name
 */
function SpecialtyQuickPicks({
  onSelect,
}: {
  onSelect: (specialty: string) => void;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Quick Pick Specialty</Label>
      <div className="flex flex-wrap gap-2">
        {SPECIALTY_QUICK_PICKS.map((specialty) => (
          <Button
            key={specialty}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onSelect(specialty)}
          >
            {specialty}
          </Button>
        ))}
      </div>
    </div>
  );
}

/**
 * Radio-style selector for referral type or urgency
 *
 * @component
 * @param props - Selector props
 * @param props.label - Field label
 * @param props.options - Available options with label and value
 * @param props.value - Currently selected value
 * @param props.onChange - Callback when selection changes
 */
function OptionSelector({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<{ label: string; value: string }>;
  value: string;
  onChange: (value: string) => void;
}): React.ReactNode {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant={value === option.value ? "default" : "outline"}
            size="sm"
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

/**
 * Referral creation form with department quick-pick and urgency selection
 *
 * Provides a form for creating internal (inter-department) or external
 * (other facility) referrals. Internal referrals show specialty quick-pick
 * buttons for one-tap selection. External referrals show facility name
 * and specialist name fields. Includes urgency selection, reason, and
 * optional clinical summary.
 *
 * @component
 * @param {ReferralFormProps} props - Component props
 * @param {string} props.appointmentId - Originating appointment ID
 * @param {Function} [props.onSuccess] - Callback after successful creation
 *
 * @example
 * ```tsx
 * <ReferralForm
 *   appointmentId="apt_123"
 *   onSuccess={() => mutate()}
 * />
 * ```
 */
export function ReferralForm({
  appointmentId,
  onSuccess,
}: ReferralFormProps): React.ReactNode {
  const { trigger, isMutating } = useCreateReferral();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateReferral>({
    resolver: zodResolver(createReferralSchema) as never,
    defaultValues: {
      appointmentId,
      referralType: "internal",
      urgency: "routine",
      reason: "",
      referredToSpecialty: "",
      referredToFacility: "",
      referredToDoctor: "",
      clinicalSummary: "",
    },
  });

  const referralType = watch("referralType");
  const currentUrgency = watch("urgency");

  const handleSpecialtyQuickPick = useCallback(
    (specialty: string) => {
      setValue("referredToSpecialty", specialty, { shouldValidate: true });
    },
    [setValue],
  );

  const handleTypeChange = useCallback(
    (type: string) => {
      setValue("referralType", type as "internal" | "external", {
        shouldValidate: true,
      });
    },
    [setValue],
  );

  const handleUrgencyChange = useCallback(
    (urgency: string) => {
      setValue("urgency", urgency as "routine" | "urgent" | "emergency", {
        shouldValidate: true,
      });
    },
    [setValue],
  );

  const onSubmit = useCallback(
    async (data: CreateReferral) => {
      try {
        await trigger(data);
        reset({
          appointmentId,
          referralType: "internal",
          urgency: "routine",
          reason: "",
          referredToSpecialty: "",
          referredToFacility: "",
          referredToDoctor: "",
          clinicalSummary: "",
        });
        onSuccess?.();
      } catch {
        // Error is handled by SWR mutation state
      }
    },
    [trigger, reset, appointmentId, onSuccess],
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <ArrowRightLeft className="h-4 w-4" />
          Create Referral
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("appointmentId")} />

          <OptionSelector
            label="Referral Type"
            options={REFERRAL_TYPE_OPTIONS}
            value={referralType}
            onChange={handleTypeChange}
          />

          {referralType === "internal" && (
            <>
              <SpecialtyQuickPicks onSelect={handleSpecialtyQuickPick} />
              <div className="space-y-2">
                <Label htmlFor="referredToSpecialty">Specialty</Label>
                <Input
                  id="referredToSpecialty"
                  placeholder="e.g., Cardiology"
                  {...register("referredToSpecialty")}
                />
              </div>
            </>
          )}

          {referralType === "external" && (
            <>
              <div className="space-y-2">
                <Label htmlFor="referredToFacility">Facility Name</Label>
                <Input
                  id="referredToFacility"
                  placeholder="e.g., City Heart Hospital"
                  {...register("referredToFacility")}
                />
                {errors.referredToFacility && (
                  <p className="text-xs text-destructive">
                    {errors.referredToFacility.message}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="referredToDoctor">
                  Specialist Name (optional)
                </Label>
                <Input
                  id="referredToDoctor"
                  placeholder="e.g., Dr. Sharma"
                  {...register("referredToDoctor")}
                />
              </div>
            </>
          )}

          <OptionSelector
            label="Urgency"
            options={URGENCY_OPTIONS}
            value={currentUrgency}
            onChange={handleUrgencyChange}
          />

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Referral</Label>
            <Textarea
              id="reason"
              placeholder="e.g., Suspected cardiac arrhythmia requiring specialist evaluation"
              rows={2}
              {...register("reason")}
            />
            {errors.reason && (
              <p className="text-xs text-destructive">
                {errors.reason.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="clinicalSummary">Clinical Summary (optional)</Label>
            <Textarea
              id="clinicalSummary"
              placeholder="Brief clinical context for the receiving specialist"
              rows={3}
              {...register("clinicalSummary")}
            />
            {errors.clinicalSummary && (
              <p className="text-xs text-destructive">
                {errors.clinicalSummary.message}
              </p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isMutating}>
            <ArrowRightLeft className="h-4 w-4 mr-2" />
            {isMutating ? "Creating Referral…" : "Create Referral"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
