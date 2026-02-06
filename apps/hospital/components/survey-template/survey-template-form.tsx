/**
 * Survey Template Form Component
 * Location: apps/hospital/components/survey-template/survey-template-form.tsx
 * Requirements: 1.1, 1.4, 6.1-6.8, 7.1, 7.2
 *
 * Multi-section form for creating and editing survey templates.
 * Sections are split into survey-template-form-sections.tsx to stay under 300 lines.
 */

"use client";

import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@healthai/ui";
import { Save, X } from "lucide-react";
import {
  createSurveyTemplateRequestSchema,
  type CreateSurveyTemplateRequest,
  type SurveyTemplateResponse,
  type SurveyType,
  type TargetAudience,
  type TriggerEvent,
  type IncentiveType,
  type DeliveryChannel,
} from "@/services/survey-template";
import {
  createSurveyTemplate,
  updateSurveyTemplate,
} from "@/lib/hooks/use-survey-template";
import {
  BasicInfoSection,
  ClassificationSection,
  SettingsSection,
} from "./survey-template-form-sections";
import {
  SchedulingSection,
  TriggerDeliverySection,
  IncentivesSection,
  CompletionSection,
} from "./survey-template-form-sections-extended";

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_VALUES: CreateSurveyTemplateRequest = {
  name: "",
  code: "",
  title: "",
  description: "",
  surveyType: "general",
  targetAudience: null,
  departmentId: null,
  doctorId: null,
  isAnonymous: false,
  allowMultipleResponses: false,
  requiresAuthentication: true,
  showProgress: true,
  showQuestionNumbers: true,
  startDate: null,
  endDate: null,
  autoTrigger: false,
  triggerEvent: null,
  triggerDelayHours: null,
  estimatedMinutes: null,
  completionMessage: "",
  redirectUrl: null,
  hasIncentive: false,
  incentiveType: null,
  incentiveValue: null,
  incentiveDescription: null,
  language: "en",
  deliveryChannels: [],
};

// ─── Types ───────────────────────────────────────────────────────────────────

interface SurveyTemplateFormProps {
  initialData?: SurveyTemplateResponse | null;
  onSuccess?: () => void;
  onCancel?: () => void;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mapResponseToFormValues(
  data: SurveyTemplateResponse,
): CreateSurveyTemplateRequest {
  return {
    name: data.name,
    code: data.code,
    title: data.title,
    description: data.description ?? "",
    surveyType: data.surveyType as SurveyType,
    targetAudience: (data.targetAudience as TargetAudience) ?? null,
    departmentId: data.departmentId ?? null,
    doctorId: data.doctorId ?? null,
    isAnonymous: data.isAnonymous,
    allowMultipleResponses: data.allowMultipleResponses,
    requiresAuthentication: data.requiresAuthentication,
    showProgress: data.showProgress,
    showQuestionNumbers: data.showQuestionNumbers,
    startDate: data.startDate ?? null,
    endDate: data.endDate ?? null,
    autoTrigger: data.autoTrigger,
    triggerEvent: (data.triggerEvent as TriggerEvent) ?? null,
    triggerDelayHours: data.triggerDelayHours ?? null,
    estimatedMinutes: data.estimatedMinutes ?? null,
    completionMessage: data.completionMessage ?? "",
    redirectUrl: data.redirectUrl ?? null,
    hasIncentive: data.hasIncentive,
    incentiveType: (data.incentiveType as IncentiveType) ?? null,
    incentiveValue: data.incentiveValue ?? null,
    incentiveDescription: data.incentiveDescription ?? null,
    language: data.language,
    deliveryChannels: (data.deliveryChannels as DeliveryChannel[]) ?? [],
  };
}

// ─── Component ───────────────────────────────────────────────────────────────

export function SurveyTemplateForm({
  initialData,
  onSuccess,
  onCancel,
}: SurveyTemplateFormProps): React.ReactElement {
  const isEdit = !!initialData;

  const form = useForm<CreateSurveyTemplateRequest>({
    resolver: zodResolver(createSurveyTemplateRequestSchema) as never,
    defaultValues: DEFAULT_VALUES,
  });

  const {
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = form;

  useEffect(() => {
    if (initialData) {
      reset(mapResponseToFormValues(initialData));
    }
  }, [initialData, reset]);

  const onSubmit: SubmitHandler<CreateSurveyTemplateRequest> = async (data) => {
    try {
      if (isEdit && initialData) {
        const { code: _code, ...updateData } = data;
        await updateSurveyTemplate(initialData.id, updateData);
      } else {
        await createSurveyTemplate(data);
      }
      onSuccess?.();
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Failed to save survey template",
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <BasicInfoSection form={form} isEdit={isEdit} />
      <ClassificationSection form={form} isEdit={isEdit} />
      <SettingsSection form={form} isEdit={isEdit} />
      <SchedulingSection form={form} isEdit={isEdit} />
      <TriggerDeliverySection form={form} isEdit={isEdit} />
      <IncentivesSection form={form} isEdit={isEdit} />
      <CompletionSection form={form} isEdit={isEdit} />

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          <Save className="h-4 w-4 mr-1" />
          {isSubmitting
            ? "Saving..."
            : isEdit
              ? "Update Template"
              : "Create Template"}
        </Button>
      </div>
    </form>
  );
}
