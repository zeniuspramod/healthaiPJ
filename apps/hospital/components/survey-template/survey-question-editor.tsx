/**
 * Survey Question Editor Component
 * Location: apps/hospital/components/survey-template/survey-question-editor.tsx
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3
 *
 * Inline question list within survey detail/edit view.
 * Orchestrates add, update, delete, and reorder of survey questions.
 * Per-question rendering delegated to survey-question-card.tsx.
 */

"use client";

import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui";
import { Plus } from "lucide-react";
import type {
  SurveyQuestionResponse,
  QuestionType,
  UpdateSurveyQuestionRequest,
} from "@/services/survey-template";
import {
  QUESTION_TYPE_LABELS,
  questionTypeEnum,
} from "@/services/survey-template";
import {
  createSurveyQuestion,
  updateSurveyQuestion,
  deleteSurveyQuestion,
  reorderSurveyQuestions,
} from "@/lib/hooks/use-survey-template";
import { SurveyQuestionCard } from "./survey-question-card";

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_QUESTION_TEXT = "New question";
const DEFAULT_OPTIONS = ["Option 1", "Option 2"];
const DEFAULT_RATING_MIN = 1;
const DEFAULT_RATING_MAX = 5;
const DEFAULT_SCALE_MIN = 0;
const DEFAULT_SCALE_MAX = 10;

// ─── Types ───────────────────────────────────────────────────────────────────

interface SurveyQuestionEditorProps {
  surveyId: string;
  questions: SurveyQuestionResponse[];
  onQuestionsChange?: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getDefaultsForType(
  questionType: QuestionType,
): Record<string, unknown> {
  switch (questionType) {
    case "multiple_choice":
    case "single_choice":
      return { options: DEFAULT_OPTIONS };
    case "rating":
      return {
        ratingMin: DEFAULT_RATING_MIN,
        ratingMax: DEFAULT_RATING_MAX,
        ratingStep: 1,
      };
    case "scale":
      return {
        scaleMin: DEFAULT_SCALE_MIN,
        scaleMax: DEFAULT_SCALE_MAX,
        scaleStep: 1,
      };
    default:
      return {};
  }
}

function buildSwapOrders(
  questions: SurveyQuestionResponse[],
  currentIndex: number,
  targetIndex: number,
): { id: string; displayOrder: number }[] {
  return [
    {
      id: questions[currentIndex].id,
      displayOrder: questions[targetIndex].displayOrder,
    },
    {
      id: questions[targetIndex].id,
      displayOrder: questions[currentIndex].displayOrder,
    },
  ];
}

// ─── Component ───────────────────────────────────────────────────────────────

export function SurveyQuestionEditor({
  surveyId,
  questions,
  onQuestionsChange,
}: SurveyQuestionEditorProps): React.ReactElement {
  const [selectedType, setSelectedType] = useState<QuestionType>("text");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sortedQuestions = [...questions].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );

  const handleAddQuestion = async (): Promise<void> => {
    setIsAdding(true);
    setError(null);
    try {
      await createSurveyQuestion(surveyId, {
        questionText: DEFAULT_QUESTION_TEXT,
        questionType: selectedType,
        displayOrder: sortedQuestions.length,
        isRequired: false,
        ...getDefaultsForType(selectedType),
      });
      onQuestionsChange?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add question");
    } finally {
      setIsAdding(false);
    }
  };

  const handleUpdateQuestion = async (
    questionId: string,
    data: UpdateSurveyQuestionRequest,
  ): Promise<void> => {
    setError(null);
    try {
      await updateSurveyQuestion(surveyId, questionId, data);
      onQuestionsChange?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update question",
      );
    }
  };

  const handleDeleteQuestion = async (questionId: string): Promise<void> => {
    setError(null);
    try {
      await deleteSurveyQuestion(surveyId, questionId);
      onQuestionsChange?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete question",
      );
    }
  };

  const handleReorder = async (
    currentIndex: number,
    targetIndex: number,
  ): Promise<void> => {
    if (targetIndex < 0 || targetIndex >= sortedQuestions.length) return;
    setError(null);
    try {
      const orders = buildSwapOrders(
        sortedQuestions,
        currentIndex,
        targetIndex,
      );
      await reorderSurveyQuestions(surveyId, { questions: orders });
      onQuestionsChange?.();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reorder questions",
      );
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            Questions ({sortedQuestions.length})
          </CardTitle>
          <div className="flex items-center gap-2">
            <Select
              value={selectedType}
              onValueChange={(v) => setSelectedType(v as QuestionType)}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Question type" />
              </SelectTrigger>
              <SelectContent>
                {questionTypeEnum.options.map((type) => (
                  <SelectItem key={type} value={type}>
                    {QUESTION_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={handleAddQuestion}
              disabled={isAdding}
            >
              <Plus className="h-4 w-4 mr-1" />
              {isAdding ? "Adding..." : "Add Question"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-destructive">{error}</p>}

        {sortedQuestions.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">
            No questions yet. Select a question type and click &quot;Add
            Question&quot; to get started.
          </p>
        )}

        {sortedQuestions.map((question, index) => (
          <SurveyQuestionCard
            key={question.id}
            question={question}
            earlierQuestions={sortedQuestions.filter(
              (q) => q.displayOrder < question.displayOrder,
            )}
            isFirst={index === 0}
            isLast={index === sortedQuestions.length - 1}
            onUpdate={handleUpdateQuestion}
            onDelete={handleDeleteQuestion}
            onMoveUp={() => handleReorder(index, index - 1)}
            onMoveDown={() => handleReorder(index, index + 1)}
          />
        ))}
      </CardContent>
    </Card>
  );
}
