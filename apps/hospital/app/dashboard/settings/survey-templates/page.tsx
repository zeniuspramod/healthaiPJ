/**
 * Survey Templates Settings Page
 * Location: apps/hospital/app/dashboard/settings/survey-templates/page.tsx
 * Requirements: 1.1, 1.2, 1.4, 8.1, 8.2, 8.3
 */

"use client";

import { useState } from "react";
import {
  SurveyTemplateList,
  SurveyTemplateForm,
  SurveyQuestionEditor,
  SurveyPreview,
} from "@/components/survey-template";
import { useSurveyTemplate } from "@/lib/hooks/use-survey-template";

type ViewMode = "list" | "create" | "edit" | "preview";

export default function SurveyTemplatesPage() {
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: selectedTemplate, mutate: revalidate } =
    useSurveyTemplate(selectedId);

  const handleCreate = () => {
    setSelectedId(null);
    setViewMode("create");
  };

  const handleEdit = (id: string) => {
    setSelectedId(id);
    setViewMode("edit");
  };

  const handleView = (id: string) => {
    setSelectedId(id);
    setViewMode("preview");
  };

  const handleSuccess = () => {
    setSelectedId(null);
    setViewMode("list");
  };

  const handleCancel = () => {
    setSelectedId(null);
    setViewMode("list");
  };

  if (viewMode === "create") {
    return (
      <div className="space-y-4">
        <SurveyTemplateForm onSuccess={handleSuccess} onCancel={handleCancel} />
      </div>
    );
  }

  if (viewMode === "edit" && selectedId && selectedTemplate) {
    const questions = Array.isArray(selectedTemplate.questions)
      ? selectedTemplate.questions
      : [];

    return (
      <div className="space-y-6">
        <SurveyTemplateForm
          initialData={selectedTemplate}
          onSuccess={handleSuccess}
          onCancel={handleCancel}
        />
        <SurveyQuestionEditor
          surveyId={selectedId}
          questions={questions}
          onQuestionsChange={() => revalidate()}
        />
      </div>
    );
  }

  if (viewMode === "preview" && selectedId && selectedTemplate) {
    const questions = Array.isArray(selectedTemplate.questions)
      ? selectedTemplate.questions
      : [];

    return (
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            onClick={handleCancel}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back to list
          </button>
        </div>
        <SurveyPreview template={selectedTemplate} questions={questions} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SurveyTemplateList
        onCreate={handleCreate}
        onEdit={handleEdit}
        onView={handleView}
      />
    </div>
  );
}
