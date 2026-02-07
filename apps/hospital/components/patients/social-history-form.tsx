/**
 * Social History Form
 * Location: apps/hospital/components/patients/social-history-form.tsx
 *
 * Structured form for recording patient social/lifestyle factors.
 * Uses react-hook-form with Zod validation from the social history contract.
 * Displays "Not recorded" for missing fields and highlights risk factors.
 *
 * @module SocialHistoryForm
 */

"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Input,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
} from "@healthai/ui";
import { HeartPulse, Save, AlertTriangle, History } from "lucide-react";
import {
  useSocialHistory,
  useUpsertSocialHistory,
} from "@/lib/hooks/use-patients";
import {
  upsertSocialHistorySchema,
  type UpsertSocialHistoryRequest,
  type SocialHistoryResponse,
} from "@/services/social-history/social-history.contract";
import { SocialHistoryTimeline } from "./social-history-timeline";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Sentinel value for "not recorded" in select dropdowns */
const NOT_RECORDED_VALUE = "__not_recorded__";

/** Enum option labels for social history fields */
const FIELD_OPTIONS: Record<string, { value: string; label: string }[]> = {
  smokingStatus: [
    { value: "never", label: "Never" },
    { value: "former", label: "Former" },
    { value: "current", label: "Current" },
    { value: "unknown", label: "Unknown" },
  ],
  alcoholUse: [
    { value: "never", label: "Never" },
    { value: "occasional", label: "Occasional" },
    { value: "moderate", label: "Moderate" },
    { value: "heavy", label: "Heavy" },
    { value: "unknown", label: "Unknown" },
  ],
  tobaccoUse: [
    { value: "never", label: "Never" },
    { value: "former", label: "Former" },
    { value: "current", label: "Current" },
    { value: "unknown", label: "Unknown" },
  ],
  substanceUse: [
    { value: "none", label: "None" },
    { value: "former", label: "Former" },
    { value: "current", label: "Current" },
    { value: "unknown", label: "Unknown" },
  ],
  dietType: [
    { value: "vegetarian", label: "Vegetarian" },
    { value: "non_vegetarian", label: "Non-Vegetarian" },
    { value: "vegan", label: "Vegan" },
    { value: "eggetarian", label: "Eggetarian" },
    { value: "other", label: "Other" },
  ],
  exerciseFrequency: [
    { value: "sedentary", label: "Sedentary" },
    { value: "light", label: "Light" },
    { value: "moderate", label: "Moderate" },
    { value: "active", label: "Active" },
    { value: "very_active", label: "Very Active" },
  ],
  sleepDuration: [
    { value: "less_than_5h", label: "< 5 hours" },
    { value: "5_to_6h", label: "5–6 hours" },
    { value: "6_to_7h", label: "6–7 hours" },
    { value: "7_to_8h", label: "7–8 hours" },
    { value: "more_than_8h", label: "> 8 hours" },
  ],
  educationLevel: [
    { value: "none", label: "None" },
    { value: "primary", label: "Primary" },
    { value: "secondary", label: "Secondary" },
    { value: "graduate", label: "Graduate" },
    { value: "postgraduate", label: "Postgraduate" },
    { value: "other", label: "Other" },
  ],
  housingStatus: [
    { value: "owned", label: "Owned" },
    { value: "rented", label: "Rented" },
    { value: "homeless", label: "Homeless" },
    { value: "assisted_living", label: "Assisted Living" },
    { value: "other", label: "Other" },
  ],
  financialStability: [
    { value: "stable", label: "Stable" },
    { value: "moderate", label: "Moderate" },
    { value: "unstable", label: "Unstable" },
    { value: "unknown", label: "Unknown" },
  ],
};

/** Human-readable labels for form field names */
const FIELD_LABELS: Record<string, string> = {
  smokingStatus: "Smoking Status",
  alcoholUse: "Alcohol Use",
  tobaccoUse: "Tobacco Use",
  substanceUse: "Substance Use",
  dietType: "Diet Type",
  exerciseFrequency: "Exercise Frequency",
  sleepDuration: "Sleep Duration",
  educationLevel: "Education Level",
  housingStatus: "Housing Status",
  financialStability: "Financial Stability",
};

/** Risk factor labels for visual indicators */
const RISK_FACTOR_LABELS: Record<string, string> = {
  current_smoker: "Current Smoker",
  heavy_alcohol: "Heavy Alcohol Use",
  current_tobacco: "Current Tobacco Use",
  current_substance: "Current Substance Use",
  sedentary: "Sedentary Lifestyle",
  poor_sleep: "Poor Sleep (<5h)",
  financial_instability: "Financial Instability",
  homeless: "Homeless",
};

// =============================================================================
// TYPES
// =============================================================================

interface SocialHistoryFormProps {
  patientId: string;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Social history form with structured enum dropdowns and risk factor display
 *
 * Loads current social history via SWR, allows editing with react-hook-form,
 * and submits via PUT upsert. Shows change history in a collapsible timeline.
 *
 * @component
 * @param {SocialHistoryFormProps} props - Patient ID
 *
 * @example
 * ```tsx
 * <SocialHistoryForm patientId="clx123abc" />
 * ```
 */
export function SocialHistoryForm({ patientId }: SocialHistoryFormProps) {
  const { data: current, isLoading, mutate } = useSocialHistory(patientId);
  const { trigger, isMutating } = useUpsertSocialHistory(patientId);
  const [showHistory, setShowHistory] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<UpsertSocialHistoryRequest>({
    resolver: zodResolver(upsertSocialHistorySchema),
    values: buildFormValues(current ?? undefined),
  });

  const onSubmit = async (data: UpsertSocialHistoryRequest) => {
    setSubmitError(null);
    try {
      await trigger(data);
      await mutate();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to save");
    }
  };

  if (isLoading) return <SocialHistoryFormSkeleton />;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HeartPulse className="h-5 w-5 text-muted-foreground" />
            <CardTitle className="text-base">Social History</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
          >
            <History className="h-4 w-4 mr-1" />
            {showHistory ? "Hide" : "Show"} History
          </Button>
        </div>
        <RiskFactorBadges factors={current?.riskFactors ?? []} />
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <LifestyleSection form={form} />
          <SocialDeterminantsSection form={form} />
          <NotesSection form={form} />
          {submitError && (
            <p className="text-sm text-destructive">{submitError}</p>
          )}
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={isMutating}>
              <Save className="h-4 w-4 mr-1" />
              {isMutating ? "Saving..." : "Save Social History"}
            </Button>
          </div>
        </form>
        {showHistory && <SocialHistoryTimeline patientId={patientId} />}
      </CardContent>
    </Card>
  );
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Builds form default values from the current social history snapshot
 *
 * @param current - Current social history response or undefined
 * @returns Form values with nulls converted to undefined
 */
function buildFormValues(
  current?: SocialHistoryResponse,
): UpsertSocialHistoryRequest {
  if (!current) return {};
  return {
    smokingStatus: current.smokingStatus ?? undefined,
    alcoholUse: current.alcoholUse ?? undefined,
    tobaccoUse: current.tobaccoUse ?? undefined,
    substanceUse: current.substanceUse ?? undefined,
    dietType: current.dietType ?? undefined,
    exerciseFrequency: current.exerciseFrequency ?? undefined,
    sleepDuration: current.sleepDuration ?? undefined,
    occupation: current.occupation ?? undefined,
    educationLevel: current.educationLevel ?? undefined,
    housingStatus: current.housingStatus ?? undefined,
    financialStability: current.financialStability ?? undefined,
    socialNotes: current.socialNotes ?? undefined,
  } as UpsertSocialHistoryRequest;
}

// =============================================================================
// FORM SECTIONS
// =============================================================================

/**
 * Lifestyle factors section (smoking, alcohol, tobacco, diet, exercise, sleep)
 *
 * @component
 * @param props - react-hook-form instance
 */
function LifestyleSection({
  form,
}: {
  form: ReturnType<typeof useForm<UpsertSocialHistoryRequest>>;
}) {
  const lifestyleFields = [
    "smokingStatus",
    "alcoholUse",
    "tobaccoUse",
    "substanceUse",
    "dietType",
    "exerciseFrequency",
    "sleepDuration",
  ] as const;

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">
        Lifestyle Factors
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {lifestyleFields.map((field) => (
          <EnumSelectField
            key={field}
            label={FIELD_LABELS[field]}
            value={form.watch(field) ?? undefined}
            options={FIELD_OPTIONS[field]}
            onChange={(val) =>
              form.setValue(field, val as never, { shouldDirty: true })
            }
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Social determinants section (occupation, education, housing, financial)
 *
 * @component
 * @param props - react-hook-form instance
 */
function SocialDeterminantsSection({
  form,
}: {
  form: ReturnType<typeof useForm<UpsertSocialHistoryRequest>>;
}) {
  const selectFields = [
    "educationLevel",
    "housingStatus",
    "financialStability",
  ] as const;

  return (
    <div className="space-y-2 pt-2 border-t">
      <h3 className="text-sm font-medium text-muted-foreground">
        Social Determinants
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Occupation</Label>
          <Input
            placeholder="Not recorded"
            {...form.register("occupation")}
            className="h-8 text-sm"
          />
        </div>
        {selectFields.map((field) => (
          <EnumSelectField
            key={field}
            label={FIELD_LABELS[field]}
            value={form.watch(field) ?? undefined}
            options={FIELD_OPTIONS[field]}
            onChange={(val) =>
              form.setValue(field, val as never, { shouldDirty: true })
            }
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Notes and change reason section
 *
 * @component
 * @param props - react-hook-form instance
 */
function NotesSection({
  form,
}: {
  form: ReturnType<typeof useForm<UpsertSocialHistoryRequest>>;
}) {
  return (
    <div className="space-y-2 pt-2 border-t">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs">Social Notes</Label>
          <Textarea
            placeholder="Additional notes..."
            {...form.register("socialNotes")}
            className="text-sm min-h-[60px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Reason for Change</Label>
          <Textarea
            placeholder="Why is this being updated?"
            {...form.register("changeNote")}
            className="text-sm min-h-[60px]"
          />
        </div>
      </div>
    </div>
  );
}

// =============================================================================
// SHARED SUB-COMPONENTS
// =============================================================================

/**
 * Enum select dropdown with "Not recorded" placeholder
 *
 * @component
 * @param props - Label, current value, options, and change handler
 */
function EnumSelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | undefined;
  options: { value: string; label: string }[];
  onChange: (value: string | undefined) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <Select
        value={value ?? NOT_RECORDED_VALUE}
        onValueChange={(v) =>
          onChange(v === NOT_RECORDED_VALUE ? undefined : v)
        }
      >
        <SelectTrigger className="h-8 text-sm">
          <SelectValue placeholder="Not recorded" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NOT_RECORDED_VALUE}>Not recorded</SelectItem>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * Risk factor badges displayed below the card header
 *
 * @component
 * @param props - Array of risk factor code strings
 */
function RiskFactorBadges({ factors }: { factors: string[] }) {
  if (factors.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5 mt-2">
      {factors.map((f) => (
        <Badge
          key={f}
          variant="secondary"
          className="text-[10px] bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
        >
          <AlertTriangle className="h-3 w-3 mr-1" />
          {RISK_FACTOR_LABELS[f] ?? f.replace(/_/g, " ")}
        </Badge>
      ))}
    </div>
  );
}

/**
 * Loading skeleton for the social history form
 *
 * @component
 */
function SocialHistoryFormSkeleton() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="h-5 w-5 text-muted-foreground" />
          <CardTitle className="text-base">Social History</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 w-20 bg-muted rounded animate-pulse" />
              <div className="h-8 w-full bg-muted rounded animate-pulse" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
