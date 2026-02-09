/**
 * Survey Preview Component
 * Location: apps/hospital/components/survey-template/survey-preview.tsx
 * Requirements: 8.1, 8.2, 8.3
 *
 * Read-only preview renderer for a survey template.
 * Renders questions with appropriate input controls, simulates conditional
 * logic, shows progress bar and question numbers per template settings.
 */

"use client";

import { useState, useMemo, useCallback } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Progress,
  Label,
} from "@healthai/ui";
import type {
  SurveyTemplateResponse,
  SurveyQuestionResponse,
  QuestionType,
  ConditionalOperator,
} from "@/services/survey-template";
import { QUESTION_TYPE_LABELS } from "@/services/survey-template";
import { QuestionRenderer } from "./survey-preview-renderers";

// ─── Types ───────────────────────────────────────────────────────────────────

type PreviewValue = string | number | boolean | string[];
type PreviewAnswers = Record<string, PreviewValue>;

interface SurveyPreviewProps {
  template: SurveyTemplateResponse;
  questions: SurveyQuestionResponse[];
}

interface ShowIfCondition {
  questionId: string;
  operator: ConditionalOperator;
  value: string | number | boolean;
}

// ─── Conditional Logic Evaluation ────────────────────────────────────────────

function evaluateCondition(
  condition: ShowIfCondition,
  answers: PreviewAnswers,
): boolean {
  const answer = answers[condition.questionId];
  if (answer === undefined) return false;

  const { operator, value } = condition;

  switch (operator) {
    case "equals":
      return String(answer) === String(value);
    case "not_equals":
      return String(answer) !== String(value);
    case "contains":
      if (Array.isArray(answer)) return answer.includes(String(value));
      return String(answer).includes(String(value));
    case "greater_than":
      return Number(answer) > Number(value);
    case "less_than":
      return Number(answer) < Number(value);
    default:
      return true;
  }
}

function isQuestionVisible(
  question: SurveyQuestionResponse,
  answers: PreviewAnswers,
): boolean {
  if (!question.showIfCondition) return true;

  const condition = question.showIfCondition as ShowIfCondition;
  if (!condition.questionId || !condition.operator) return true;

  return evaluateCondition(condition, answers);
}

// ─── Progress Calculation ────────────────────────────────────────────────────

function calculateProgress(
  visibleQuestions: SurveyQuestionResponse[],
  answers: PreviewAnswers,
): number {
  const requiredVisible = visibleQuestions.filter((q) => q.isRequired);
  if (requiredVisible.length === 0) return 100;

  const answered = requiredVisible.filter((q) => {
    const val = answers[q.id];
    if (val === undefined || val === "") return false;
    if (Array.isArray(val)) return val.length > 0;
    return true;
  });

  return Math.round((answered.length / requiredVisible.length) * 100);
}

// ─── Question Card ───────────────────────────────────────────────────────────

function PreviewQuestionCard({
  question,
  questionNumber,
  showNumber,
  value,
  onChange,
}: {
  question: SurveyQuestionResponse;
  questionNumber: number;
  showNumber: boolean;
  value: PreviewValue | undefined;
  onChange: (value: PreviewValue) => void;
}): React.ReactElement {
  const questionType = question.questionType as QuestionType;
  const options = Array.isArray(question.options)
    ? (question.options as string[])
    : [];

  return (
    <Card>
      <CardContent className="pt-6 space-y-3">
        <div className="flex items-start gap-2">
          {showNumber && (
            <span className="mt-0.5 text-sm font-medium text-muted-foreground">
              {questionNumber}.
            </span>
          )}
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium leading-snug">
                {question.questionText}
                {question.isRequired && (
                  <span className="ml-1 text-destructive">*</span>
                )}
              </Label>
              <Badge variant="outline" className="text-xs shrink-0">
                {QUESTION_TYPE_LABELS[questionType] ?? questionType}
              </Badge>
            </div>
            {question.helpText && (
              <p className="text-xs text-muted-foreground">
                {question.helpText}
              </p>
            )}
          </div>
        </div>

        <QuestionRenderer
          questionId={question.id}
          questionType={questionType}
          options={options}
          ratingMin={question.ratingMin}
          ratingMax={question.ratingMax}
          scaleMin={question.scaleMin}
          scaleMax={question.scaleMax}
          scaleStep={question.scaleStep}
          value={value}
          onChange={onChange}
        />
      </CardContent>
    </Card>
  );
}

// ─── Completion Message ──────────────────────────────────────────────────────

function CompletionSection({
  message,
}: {
  message: string | null;
}): React.ReactElement | null {
  if (!message) return null;

  return (
    <Card className="border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950">
      <CardContent className="pt-6">
        <p className="text-center text-sm text-green-700 dark:text-green-300">
          {message}
        </p>
      </CardContent>
    </Card>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function SurveyPreview({
  template,
  questions,
}: SurveyPreviewProps): React.ReactElement {
  const [answers, setAnswers] = useState<PreviewAnswers>({});

  const sortedQuestions = useMemo(
    () => [...questions].sort((a, b) => a.displayOrder - b.displayOrder),
    [questions],
  );

  const visibleQuestions = useMemo(
    () => sortedQuestions.filter((q) => isQuestionVisible(q, answers)),
    [sortedQuestions, answers],
  );

  const progress = useMemo(
    () => calculateProgress(visibleQuestions, answers),
    [visibleQuestions, answers],
  );

  const handleAnswerChange = useCallback(
    (questionId: string, value: PreviewValue): void => {
      setAnswers((prev) => ({ ...prev, [questionId]: value }));
    },
    [],
  );

  let visibleIndex = 0;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{template.title}</CardTitle>
          {template.description && (
            <p className="text-sm text-muted-foreground">
              {template.description}
            </p>
          )}
          {template.estimatedMinutes && (
            <p className="text-xs text-muted-foreground">
              Estimated time: {template.estimatedMinutes} min
            </p>
          )}
        </CardHeader>
        {template.showProgress && (
          <CardContent className="pt-0">
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>
          </CardContent>
        )}
      </Card>

      {visibleQuestions.map((question) => {
        visibleIndex += 1;
        return (
          <PreviewQuestionCard
            key={question.id}
            question={question}
            questionNumber={visibleIndex}
            showNumber={template.showQuestionNumbers}
            value={answers[question.id]}
            onChange={(value) => handleAnswerChange(question.id, value)}
          />
        );
      })}

      <CompletionSection message={template.completionMessage} />
    </div>
  );
}
