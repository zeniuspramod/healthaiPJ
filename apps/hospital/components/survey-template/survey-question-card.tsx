/**
 * Survey Question Card Component
 * Location: apps/hospital/components/survey-template/survey-question-card.tsx
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3
 *
 * Per-question card with inline editing, type-specific config,
 * conditional logic, reorder buttons, and delete with dependency check.
 * Type-specific config sub-components in survey-question-config.tsx.
 */

"use client";

import { useState } from "react";
import {
  Button,
  Textarea,
  Switch,
  Input,
  Label,
  Card,
  CardContent,
  CardHeader,
  Badge,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@healthai/ui";
import { Trash2, ChevronUp, ChevronDown, GripVertical } from "lucide-react";
import type {
  SurveyQuestionResponse,
  QuestionType,
  UpdateSurveyQuestionRequest,
} from "@/services/survey-template";
import { QUESTION_TYPE_LABELS } from "@/services/survey-template";
import {
  OptionsEditor,
  RangeConfig,
  ConditionalLogicSection,
} from "./survey-question-config";

// ─── Constants ───────────────────────────────────────────────────────────────

const TYPES_WITH_OPTIONS: QuestionType[] = ["multiple_choice", "single_choice"];
const TYPES_WITH_PLACEHOLDER: QuestionType[] = [
  "text",
  "textarea",
  "email",
  "phone",
];

// ─── Types ───────────────────────────────────────────────────────────────────

interface SurveyQuestionCardProps {
  question: SurveyQuestionResponse;
  earlierQuestions: SurveyQuestionResponse[];
  isFirst: boolean;
  isLast: boolean;
  onUpdate: (
    questionId: string,
    data: UpdateSurveyQuestionRequest,
  ) => Promise<void>;
  onDelete: (questionId: string) => Promise<void>;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

// ─── Header Actions ──────────────────────────────────────────────────────────

function QuestionActions({
  questionId,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  questionId: string;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: (id: string) => Promise<void>;
}): React.ReactElement {
  return (
    <div className="ml-auto flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onMoveUp}
        disabled={isFirst}
      >
        <ChevronUp className="h-4 w-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={onMoveDown}
        disabled={isLast}
      >
        <ChevronDown className="h-4 w-4" />
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button type="button" variant="ghost" size="sm">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Question</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this question? Other questions
              that depend on it may be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDelete(questionId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ─── Type-Specific Config ────────────────────────────────────────────────────

function TypeSpecificConfig({
  question,
  questionType,
  onUpdate,
}: {
  question: SurveyQuestionResponse;
  questionType: QuestionType;
  onUpdate: (data: UpdateSurveyQuestionRequest) => void;
}): React.ReactElement {
  const options = (
    Array.isArray(question.options) ? question.options : []
  ) as string[];

  return (
    <>
      {TYPES_WITH_OPTIONS.includes(questionType) && (
        <OptionsEditor
          options={options}
          onChange={(opts) => onUpdate({ options: opts })}
        />
      )}

      {questionType === "rating" && (
        <RangeConfig
          label="Rating"
          min={question.ratingMin}
          max={question.ratingMax}
          step={question.ratingStep}
          onMinChange={(v) => onUpdate({ ratingMin: v })}
          onMaxChange={(v) => onUpdate({ ratingMax: v })}
          onStepChange={(v) => onUpdate({ ratingStep: v })}
        />
      )}

      {questionType === "scale" && (
        <RangeConfig
          label="Scale"
          min={question.scaleMin}
          max={question.scaleMax}
          step={question.scaleStep}
          onMinChange={(v) => onUpdate({ scaleMin: v })}
          onMaxChange={(v) => onUpdate({ scaleMax: v })}
          onStepChange={(v) => onUpdate({ scaleStep: v })}
        />
      )}

      {TYPES_WITH_PLACEHOLDER.includes(questionType) && (
        <div className="space-y-2">
          <Label className="text-xs">Placeholder</Label>
          <Input
            value={question.placeholder ?? ""}
            onChange={(e) => onUpdate({ placeholder: e.target.value || null })}
            placeholder="Placeholder text for respondent..."
          />
        </div>
      )}
    </>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function SurveyQuestionCard({
  question,
  earlierQuestions,
  isFirst,
  isLast,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: SurveyQuestionCardProps): React.ReactElement {
  const [isSaving, setIsSaving] = useState(false);
  const questionType = question.questionType as QuestionType;

  const handleFieldUpdate = async (
    data: UpdateSurveyQuestionRequest,
  ): Promise<void> => {
    setIsSaving(true);
    try {
      await onUpdate(question.id, data);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className={isSaving ? "opacity-70" : ""}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium text-muted-foreground">
            Q{question.displayOrder + 1}
          </span>
          <Badge variant="secondary">
            {QUESTION_TYPE_LABELS[questionType] ?? questionType}
          </Badge>
          {question.isRequired && <Badge variant="destructive">Required</Badge>}
          <QuestionActions
            questionId={question.id}
            isFirst={isFirst}
            isLast={isLast}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onDelete={onDelete}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Textarea
          value={question.questionText}
          onChange={(e) => handleFieldUpdate({ questionText: e.target.value })}
          placeholder="Enter question text..."
          rows={2}
        />

        <div className="flex items-center gap-2">
          <Switch
            checked={question.isRequired}
            onCheckedChange={(v) => handleFieldUpdate({ isRequired: v })}
          />
          <Label className="text-sm">Required</Label>
        </div>

        <TypeSpecificConfig
          question={question}
          questionType={questionType}
          onUpdate={(data) => handleFieldUpdate(data)}
        />

        <ConditionalLogicSection
          question={question}
          earlierQuestions={earlierQuestions}
          onUpdate={(data) => handleFieldUpdate(data)}
        />
      </CardContent>
    </Card>
  );
}
