/**
 * Survey Preview Question Renderers
 * Location: apps/hospital/components/survey-template/survey-preview-renderers.tsx
 * Requirements: 8.2
 *
 * Per-question-type read-only preview renderers.
 * Each renderer displays the appropriate input control for its question type.
 */

"use client";

import {
  Input,
  Textarea,
  Checkbox,
  Label,
  RadioGroup,
  RadioGroupItem,
  Slider,
  Button,
} from "@healthai/ui";
import { Star } from "lucide-react";
import type { QuestionType } from "@/services/survey-template";

// ─── Constants ───────────────────────────────────────────────────────────────

const NPS_MIN = 0;
const NPS_MAX = 10;
const DEFAULT_RATING_MIN = 1;
const DEFAULT_RATING_MAX = 5;
const DEFAULT_SCALE_MIN = 0;
const DEFAULT_SCALE_MAX = 10;
const DEFAULT_SCALE_STEP = 1;

const INPUT_TYPE_MAP: Record<string, { type: string; placeholder: string }> = {
  text: { type: "text", placeholder: "Short text answer..." },
  email: { type: "email", placeholder: "email@example.com" },
  phone: { type: "tel", placeholder: "Phone number..." },
  date: { type: "date", placeholder: "" },
};

// ─── Types ───────────────────────────────────────────────────────────────────

export type PreviewValue = string | number | boolean | string[];

interface RendererProps {
  questionId: string;
  value: PreviewValue | undefined;
  onChange: (value: PreviewValue) => void;
}

interface QuestionRendererProps extends RendererProps {
  questionType: QuestionType;
  options: string[];
  ratingMin: number | null;
  ratingMax: number | null;
  scaleMin: number | null;
  scaleMax: number | null;
  scaleStep: number | null;
}

// ─── Input Renderers ─────────────────────────────────────────────────────────

function InputRenderer({
  questionId,
  value,
  onChange,
  inputType,
  placeholder,
}: RendererProps & {
  inputType: string;
  placeholder: string;
}): React.ReactElement {
  return (
    <Input
      id={questionId}
      type={inputType}
      placeholder={placeholder}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function TextareaRenderer({
  questionId,
  value,
  onChange,
}: RendererProps): React.ReactElement {
  return (
    <Textarea
      id={questionId}
      placeholder="Long text answer..."
      rows={3}
      value={typeof value === "string" ? value : ""}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

// ─── Choice Renderers ────────────────────────────────────────────────────────

function SingleChoiceRenderer({
  questionId,
  options,
  value,
  onChange,
}: RendererProps & { options: string[] }): React.ReactElement {
  return (
    <RadioGroup
      value={typeof value === "string" ? value : ""}
      onValueChange={(v) => onChange(v)}
    >
      {options.map((option) => (
        <div key={option} className="flex items-center gap-2">
          <RadioGroupItem value={option} id={`${questionId}-${option}`} />
          <Label htmlFor={`${questionId}-${option}`} className="font-normal">
            {option}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}

function MultipleChoiceRenderer({
  questionId,
  options,
  value,
  onChange,
}: RendererProps & { options: string[] }): React.ReactElement {
  const selected = Array.isArray(value) ? value : [];

  const handleToggle = (option: string, checked: boolean): void => {
    const next = checked
      ? [...selected, option]
      : selected.filter((v) => v !== option);
    onChange(next);
  };

  return (
    <div className="space-y-2">
      {options.map((option) => (
        <div key={option} className="flex items-center gap-2">
          <Checkbox
            id={`${questionId}-${option}`}
            checked={selected.includes(option)}
            onCheckedChange={(checked) => handleToggle(option, !!checked)}
          />
          <Label htmlFor={`${questionId}-${option}`} className="font-normal">
            {option}
          </Label>
        </div>
      ))}
    </div>
  );
}

function YesNoRenderer({
  questionId,
  value,
  onChange,
}: RendererProps): React.ReactElement {
  return (
    <RadioGroup
      value={typeof value === "string" ? value : ""}
      onValueChange={(v) => onChange(v)}
    >
      <div className="flex items-center gap-2">
        <RadioGroupItem value="yes" id={`${questionId}-yes`} />
        <Label htmlFor={`${questionId}-yes`} className="font-normal">
          Yes
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="no" id={`${questionId}-no`} />
        <Label htmlFor={`${questionId}-no`} className="font-normal">
          No
        </Label>
      </div>
    </RadioGroup>
  );
}

// ─── Rating / NPS / Scale Renderers ──────────────────────────────────────────

function RatingRenderer({
  value,
  ratingMin,
  ratingMax,
  onChange,
}: RendererProps & {
  ratingMin: number;
  ratingMax: number;
}): React.ReactElement {
  const currentRating = typeof value === "number" ? value : 0;
  const stars = Array.from(
    { length: ratingMax - ratingMin + 1 },
    (_, i) => ratingMin + i,
  );

  return (
    <div className="flex items-center gap-1" role="group" aria-label="Rating">
      {stars.map((starValue) => (
        <button
          key={starValue}
          type="button"
          className="p-0.5 transition-colors hover:text-yellow-400"
          onClick={() => onChange(starValue)}
          aria-label={`${starValue} star${starValue !== 1 ? "s" : ""}`}
        >
          <Star
            className={`h-6 w-6 ${
              starValue <= currentRating
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground"
            }`}
          />
        </button>
      ))}
      {currentRating > 0 && (
        <span className="ml-2 text-sm text-muted-foreground">
          {currentRating}/{ratingMax}
        </span>
      )}
    </div>
  );
}

function NpsRenderer({ value, onChange }: RendererProps): React.ReactElement {
  const currentValue = typeof value === "number" ? value : -1;
  const scores = Array.from(
    { length: NPS_MAX - NPS_MIN + 1 },
    (_, i) => NPS_MIN + i,
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        {scores.map((score) => (
          <Button
            key={score}
            type="button"
            variant={currentValue === score ? "default" : "outline"}
            size="sm"
            className="h-9 w-9 p-0"
            onClick={() => onChange(score)}
            aria-label={`Score ${score}`}
          >
            {score}
          </Button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Not at all likely</span>
        <span>Extremely likely</span>
      </div>
    </div>
  );
}

function ScaleRenderer({
  value,
  scaleMin,
  scaleMax,
  scaleStep,
  onChange,
}: RendererProps & {
  scaleMin: number;
  scaleMax: number;
  scaleStep: number;
}): React.ReactElement {
  const currentValue = typeof value === "number" ? value : scaleMin;

  return (
    <div className="space-y-2">
      <Slider
        min={scaleMin}
        max={scaleMax}
        step={scaleStep}
        value={[currentValue]}
        onValueChange={([v]) => onChange(v)}
        aria-label="Scale"
      />
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{scaleMin}</span>
        <span>{currentValue}</span>
        <span>{scaleMax}</span>
      </div>
    </div>
  );
}

// ─── Renderer Dispatcher ─────────────────────────────────────────────────────

export function QuestionRenderer({
  questionId,
  questionType,
  options,
  ratingMin,
  ratingMax,
  scaleMin,
  scaleMax,
  scaleStep,
  value,
  onChange,
}: QuestionRendererProps): React.ReactElement {
  const baseProps = { questionId, value, onChange };

  if (questionType in INPUT_TYPE_MAP) {
    const { type, placeholder } = INPUT_TYPE_MAP[questionType];
    return (
      <InputRenderer
        {...baseProps}
        inputType={type}
        placeholder={placeholder}
      />
    );
  }

  switch (questionType) {
    case "textarea":
      return <TextareaRenderer {...baseProps} />;
    case "single_choice":
      return <SingleChoiceRenderer {...baseProps} options={options} />;
    case "multiple_choice":
      return <MultipleChoiceRenderer {...baseProps} options={options} />;
    case "yes_no":
      return <YesNoRenderer {...baseProps} />;
    case "rating":
      return (
        <RatingRenderer
          {...baseProps}
          ratingMin={ratingMin ?? DEFAULT_RATING_MIN}
          ratingMax={ratingMax ?? DEFAULT_RATING_MAX}
        />
      );
    case "nps":
      return <NpsRenderer {...baseProps} />;
    case "scale":
      return (
        <ScaleRenderer
          {...baseProps}
          scaleMin={scaleMin ?? DEFAULT_SCALE_MIN}
          scaleMax={scaleMax ?? DEFAULT_SCALE_MAX}
          scaleStep={scaleStep ?? DEFAULT_SCALE_STEP}
        />
      );
    default:
      return (
        <InputRenderer
          {...baseProps}
          inputType="text"
          placeholder="Answer..."
        />
      );
  }
}
