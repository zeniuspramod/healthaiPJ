/**
 * Survey Question Type-Specific Config Components
 * Location: apps/hospital/components/survey-template/survey-question-config.tsx
 * Requirements: 4.5, 4.6, 4.7, 5.1, 5.2, 5.3
 *
 * Sub-components for question type-specific configuration:
 * - OptionsEditor: MC/SC option list management
 * - RangeConfig: Rating and Scale min/max/step inputs
 * - ConditionalLogicSection: dependsOn, operator, value inputs
 */

"use client";

import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
} from "@healthai/ui";
import { Trash2 } from "lucide-react";
import type {
  SurveyQuestionResponse,
  ConditionalOperator,
  UpdateSurveyQuestionRequest,
} from "@/services/survey-template";
import { conditionalOperatorEnum } from "@/services/survey-template";

// ─── Constants ───────────────────────────────────────────────────────────────

const OPERATOR_LABELS: Record<ConditionalOperator, string> = {
  equals: "Equals",
  not_equals: "Not Equals",
  contains: "Contains",
  greater_than: "Greater Than",
  less_than: "Less Than",
};

const MIN_OPTIONS_COUNT = 2;

// ─── Types ───────────────────────────────────────────────────────────────────

interface ShowIfConditionValue {
  questionId?: string;
  operator?: string;
  value?: string | number | boolean;
}

// ─── Options Editor ──────────────────────────────────────────────────────────

export function OptionsEditor({
  options,
  onChange,
}: {
  options: string[];
  onChange: (opts: string[]) => void;
}): React.ReactElement {
  const updateOption = (index: number, value: string): void => {
    const updated = [...options];
    updated[index] = value;
    onChange(updated);
  };

  const removeOption = (index: number): void => {
    onChange(options.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2">
      <Label>Options (min {MIN_OPTIONS_COUNT})</Label>
      {options.map((opt, i) => (
        <div key={i} className="flex gap-2">
          <Input
            value={opt}
            onChange={(e) => updateOption(i, e.target.value)}
            placeholder={`Option ${i + 1}`}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => removeOption(i)}
            disabled={options.length <= MIN_OPTIONS_COUNT}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...options, ""])}
      >
        Add Option
      </Button>
    </div>
  );
}

// ─── Range Config ────────────────────────────────────────────────────────────

export function RangeConfig({
  label,
  min,
  max,
  step,
  onMinChange,
  onMaxChange,
  onStepChange,
}: {
  label: string;
  min: number | null;
  max: number | null;
  step: number | null;
  onMinChange: (v: number | null) => void;
  onMaxChange: (v: number | null) => void;
  onStepChange: (v: number | null) => void;
}): React.ReactElement {
  const parseNum = (v: string): number | null => (v === "" ? null : Number(v));

  return (
    <div className="space-y-2">
      <Label>{label} Configuration</Label>
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Min</Label>
          <Input
            type="number"
            value={min ?? ""}
            onChange={(e) => onMinChange(parseNum(e.target.value))}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Max</Label>
          <Input
            type="number"
            value={max ?? ""}
            onChange={(e) => onMaxChange(parseNum(e.target.value))}
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Step</Label>
          <Input
            type="number"
            min={1}
            value={step ?? ""}
            onChange={(e) => onStepChange(parseNum(e.target.value))}
          />
        </div>
      </div>
    </div>
  );
}

// ─── Conditional Logic Section ───────────────────────────────────────────────

export function ConditionalLogicSection({
  question,
  earlierQuestions,
  onUpdate,
}: {
  question: SurveyQuestionResponse;
  earlierQuestions: SurveyQuestionResponse[];
  onUpdate: (data: UpdateSurveyQuestionRequest) => void;
}): React.ReactElement {
  const condition = question.showIfCondition as ShowIfConditionValue | null;
  const dependsOn = question.dependsOn ?? "";

  const handleDependsOnChange = (value: string): void => {
    const cleared = value === "none";
    onUpdate({
      dependsOn: cleared ? null : value,
      showIfCondition: cleared
        ? null
        : { questionId: value, operator: "equals", value: "" },
    });
  };

  const handleOperatorChange = (operator: string): void => {
    onUpdate({
      showIfCondition: {
        questionId: condition?.questionId ?? dependsOn,
        operator: operator as ConditionalOperator,
        value: condition?.value ?? "",
      },
    });
  };

  const handleValueChange = (value: string): void => {
    onUpdate({
      showIfCondition: {
        questionId: condition?.questionId ?? dependsOn,
        operator: (condition?.operator ?? "equals") as ConditionalOperator,
        value,
      },
    });
  };

  if (earlierQuestions.length === 0) return <></>;

  return (
    <div className="space-y-2 border-t pt-3">
      <Label className="text-xs font-semibold text-muted-foreground">
        Conditional Logic
      </Label>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">Depends On</Label>
          <Select
            value={dependsOn || "none"}
            onValueChange={handleDependsOnChange}
          >
            <SelectTrigger>
              <SelectValue placeholder="None" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {earlierQuestions.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  Q{q.displayOrder + 1}: {q.questionText.slice(0, 30)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {dependsOn && (
          <>
            <div className="space-y-1">
              <Label className="text-xs">Operator</Label>
              <Select
                value={condition?.operator ?? "equals"}
                onValueChange={handleOperatorChange}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {conditionalOperatorEnum.options.map((op) => (
                    <SelectItem key={op} value={op}>
                      {OPERATOR_LABELS[op]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Value</Label>
              <Input
                value={String(condition?.value ?? "")}
                onChange={(e) => handleValueChange(e.target.value)}
                placeholder="Expected value"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
