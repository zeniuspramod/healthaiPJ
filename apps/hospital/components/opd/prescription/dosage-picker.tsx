/**
 * Dosage Picker Component
 * Location: apps/hospital/components/opd/prescription/dosage-picker.tsx
 *
 * Quick-pick selectors for dosage, frequency (OD/BD/TDS/QID/SOS/HS/Stat),
 * route, and duration. Designed for minimal typing — doctors tap to select
 * common values instead of typing. All fields are overridable via free-text.
 *
 * @module DosagePicker
 */

"use client";

import { useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Badge,
} from "@healthai/ui";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Clock } from "lucide-react";
import {
  DOSAGE_FORMS,
  ROUTES,
  FREQUENCY_CODES,
} from "@/services/opd/prescription";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Frequency code display labels for quick-pick buttons */
const FREQUENCY_LABELS: Record<string, string> = {
  OD: "Once daily",
  BD: "Twice daily",
  TDS: "Thrice daily",
  QID: "Four times daily",
  SOS: "As needed",
  HS: "At bedtime",
  STAT: "Immediately",
  WEEKLY: "Once weekly",
  OTHER: "Other",
};

/** Common duration quick-pick options */
const DURATION_OPTIONS = [
  { label: "3 days", value: "3 days", days: 3 },
  { label: "5 days", value: "5 days", days: 5 },
  { label: "7 days", value: "7 days", days: 7 },
  { label: "10 days", value: "10 days", days: 10 },
  { label: "14 days", value: "14 days", days: 14 },
  { label: "1 month", value: "30 days", days: 30 },
  { label: "3 months", value: "90 days", days: 90 },
] as const;

/** Primary frequency codes shown as quick-pick buttons */
const PRIMARY_FREQUENCY_CODES = [
  "OD",
  "BD",
  "TDS",
  "QID",
  "SOS",
  "HS",
  "STAT",
] as const;

// =============================================================================
// TYPES
// =============================================================================

/** Dosage values managed by this picker */
export interface DosageValues {
  dosage: string;
  dosageForm: string;
  route: string;
  frequency: string;
  frequencyCode: string;
  duration: string;
  durationDays: number | undefined;
  quantity: number;
  quantityUnit: string;
  instructions: string;
  beforeFood: boolean;
  afterFood: boolean;
}

/** Props for the DosagePicker component */
interface DosagePickerProps {
  /** Current dosage values */
  values: DosageValues;
  /** Callback when any dosage value changes */
  onChange: (values: DosageValues) => void;
}

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Quick-pick dosage, frequency, route, and duration selectors
 *
 * Provides tap-to-select buttons for common frequencies (OD/BD/TDS/QID/SOS/HS/Stat),
 * dropdowns for dosage form and route, quick-pick duration chips, and input fields
 * for dosage amount, quantity, and instructions.
 *
 * @component
 * @param {DosagePickerProps} props - Component props
 * @param {DosageValues} props.values - Current dosage values
 * @param {Function} props.onChange - Callback with updated DosageValues
 *
 * @example
 * ```tsx
 * <DosagePicker
 *   values={dosageValues}
 *   onChange={(updated) => setDosageValues(updated)}
 * />
 * ```
 */
export function DosagePicker({
  values,
  onChange,
}: DosagePickerProps): React.ReactNode {
  const updateField = useCallback(
    <K extends keyof DosageValues>(field: K, value: DosageValues[K]) => {
      onChange({ ...values, [field]: value });
    },
    [values, onChange],
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Dosage & Schedule
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <DosageAmountRow values={values} updateField={updateField} />
        <FormAndRouteRow values={values} updateField={updateField} />
        <FrequencyPicker
          selected={values.frequencyCode}
          onSelect={(code) => {
            updateField("frequencyCode", code);
            updateField("frequency", FREQUENCY_LABELS[code] ?? code);
          }}
        />
        <DurationPicker values={values} updateField={updateField} />
        <QuantityRow values={values} updateField={updateField} />
        <FoodTimingRow values={values} updateField={updateField} />
        <InstructionsRow values={values} updateField={updateField} />
      </CardContent>
    </Card>
  );
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/** Generic field updater type */
type FieldUpdater = <K extends keyof DosageValues>(
  field: K,
  value: DosageValues[K],
) => void;

/** Shared props for sub-component rows */
interface RowProps {
  values: DosageValues;
  updateField: FieldUpdater;
}

/**
 * Dosage amount input field
 *
 * @component
 * @param {RowProps} props - Component props
 */
function DosageAmountRow({ values, updateField }: RowProps): React.ReactNode {
  return (
    <div>
      <Label className="text-xs font-medium">Dosage</Label>
      <Input
        value={values.dosage}
        onChange={(e) => updateField("dosage", e.target.value)}
        placeholder="e.g., 500mg, 10ml"
        className="mt-1"
      />
    </div>
  );
}

/**
 * Dosage form and route dropdowns side by side
 *
 * @component
 * @param {RowProps} props - Component props
 */
function FormAndRouteRow({ values, updateField }: RowProps): React.ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <Label className="text-xs font-medium">Form</Label>
        <Select
          value={values.dosageForm}
          onValueChange={(v) => updateField("dosageForm", v)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Select form" />
          </SelectTrigger>
          <SelectContent>
            {DOSAGE_FORMS.map((form) => (
              <SelectItem key={form} value={form}>
                {form.charAt(0).toUpperCase() + form.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label className="text-xs font-medium">Route</Label>
        <Select
          value={values.route}
          onValueChange={(v) => updateField("route", v)}
        >
          <SelectTrigger className="mt-1">
            <SelectValue placeholder="Select route" />
          </SelectTrigger>
          <SelectContent>
            {ROUTES.map((route) => (
              <SelectItem key={route} value={route}>
                {route.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/** Props for the FrequencyPicker component */
interface FrequencyPickerProps {
  /** Currently selected frequency code */
  selected: string;
  /** Callback when a frequency is selected */
  onSelect: (code: string) => void;
}

/**
 * Quick-pick frequency buttons (OD/BD/TDS/QID/SOS/HS/Stat)
 *
 * @component
 * @param {FrequencyPickerProps} props - Component props
 */
function FrequencyPicker({
  selected,
  onSelect,
}: FrequencyPickerProps): React.ReactNode {
  return (
    <div>
      <Label className="text-xs font-medium">Frequency</Label>
      <div className="flex flex-wrap gap-1.5 mt-1">
        {PRIMARY_FREQUENCY_CODES.map((code) => (
          <Badge
            key={code}
            variant={selected === code ? "default" : "outline"}
            className="cursor-pointer text-xs px-2.5 py-1"
            onClick={() => onSelect(code)}
          >
            {code}
          </Badge>
        ))}
      </div>
      {selected && FREQUENCY_LABELS[selected] && (
        <p className="text-xs text-muted-foreground mt-1">
          {FREQUENCY_LABELS[selected]}
        </p>
      )}
    </div>
  );
}

/**
 * Duration quick-pick chips with custom input fallback
 *
 * @component
 * @param {RowProps} props - Component props
 */
function DurationPicker({ values, updateField }: RowProps): React.ReactNode {
  const handleDurationSelect = useCallback(
    (option: (typeof DURATION_OPTIONS)[number]) => {
      updateField("duration", option.value);
      updateField("durationDays", option.days);
    },
    [updateField],
  );

  return (
    <div>
      <Label className="text-xs font-medium">Duration</Label>
      <div className="flex flex-wrap gap-1.5 mt-1">
        {DURATION_OPTIONS.map((option) => (
          <Badge
            key={option.value}
            variant={values.duration === option.value ? "default" : "outline"}
            className="cursor-pointer text-xs px-2.5 py-1"
            onClick={() => handleDurationSelect(option)}
          >
            {option.label}
          </Badge>
        ))}
      </div>
      <Input
        value={values.duration}
        onChange={(e) => updateField("duration", e.target.value)}
        placeholder="Custom duration"
        className="mt-2"
      />
    </div>
  );
}

/**
 * Quantity and unit input fields
 *
 * @component
 * @param {RowProps} props - Component props
 */
function QuantityRow({ values, updateField }: RowProps): React.ReactNode {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>
        <Label className="text-xs font-medium">Quantity</Label>
        <Input
          type="number"
          min={1}
          value={values.quantity || ""}
          onChange={(e) =>
            updateField("quantity", parseInt(e.target.value, 10) || 0)
          }
          placeholder="Qty"
          className="mt-1"
        />
      </div>
      <div>
        <Label className="text-xs font-medium">Unit</Label>
        <Input
          value={values.quantityUnit}
          onChange={(e) => updateField("quantityUnit", e.target.value)}
          placeholder="e.g., tablets, ml"
          className="mt-1"
        />
      </div>
    </div>
  );
}

/**
 * Before/after food toggle buttons
 *
 * @component
 * @param {RowProps} props - Component props
 */
function FoodTimingRow({ values, updateField }: RowProps): React.ReactNode {
  return (
    <div>
      <Label className="text-xs font-medium">Timing</Label>
      <div className="flex gap-2 mt-1">
        <Badge
          variant={values.beforeFood ? "default" : "outline"}
          className="cursor-pointer text-xs px-3 py-1"
          onClick={() => {
            updateField("beforeFood", !values.beforeFood);
            if (!values.beforeFood) updateField("afterFood", false);
          }}
        >
          Before Food
        </Badge>
        <Badge
          variant={values.afterFood ? "default" : "outline"}
          className="cursor-pointer text-xs px-3 py-1"
          onClick={() => {
            updateField("afterFood", !values.afterFood);
            if (!values.afterFood) updateField("beforeFood", false);
          }}
        >
          After Food
        </Badge>
      </div>
    </div>
  );
}

/**
 * Special instructions text input
 *
 * @component
 * @param {RowProps} props - Component props
 */
function InstructionsRow({ values, updateField }: RowProps): React.ReactNode {
  return (
    <div>
      <Label className="text-xs font-medium">Instructions</Label>
      <Input
        value={values.instructions}
        onChange={(e) => updateField("instructions", e.target.value)}
        placeholder="Special instructions (e.g., take with water)"
        className="mt-1"
      />
    </div>
  );
}
