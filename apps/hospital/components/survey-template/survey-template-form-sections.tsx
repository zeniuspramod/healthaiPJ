/**
 * Survey Template Form Sections (Part 1)
 * Location: apps/hospital/components/survey-template/survey-template-form-sections.tsx
 * Requirements: 1.1, 1.4, 6.1-6.8
 *
 * Contains: BasicInfoSection, ClassificationSection, SettingsSection
 * Remaining sections in survey-template-form-sections-extended.tsx
 */

"use client";

import { type UseFormReturn } from "react-hook-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
  Switch,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Label,
} from "@healthai/ui";
import type {
  CreateSurveyTemplateRequest,
  SurveyType,
  TargetAudience,
} from "@/services/survey-template";
import {
  SURVEY_TYPE_LABELS,
  TARGET_AUDIENCE_LABELS,
} from "@/services/survey-template";

// ─── Shared Types & Helper (re-exported for extended sections) ───────────────

export interface SectionProps {
  form: UseFormReturn<CreateSurveyTemplateRequest>;
  isEdit: boolean;
}

export function FieldError({ message }: { message?: string }): React.ReactNode {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

// ─── Basic Info Section ──────────────────────────────────────────────────────

export function BasicInfoSection({
  form,
  isEdit,
}: SectionProps): React.ReactElement {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Basic Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="Patient Satisfaction Survey"
            />
            <FieldError message={errors.name?.message as string} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">Code *</Label>
            <Input
              id="code"
              {...register("code")}
              placeholder="POST_DISCHARGE_V1"
              disabled={isEdit}
            />
            <FieldError message={errors.code?.message as string} />
            {isEdit && (
              <p className="text-xs text-muted-foreground">
                Code cannot be changed after creation
              </p>
            )}
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            {...register("title")}
            placeholder="How was your experience?"
          />
          <FieldError message={errors.title?.message as string} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            {...register("description")}
            placeholder="Brief description of this survey..."
            rows={3}
          />
          <FieldError message={errors.description?.message as string} />
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Classification Section ──────────────────────────────────────────────────

export function ClassificationSection({
  form,
}: SectionProps): React.ReactElement {
  const {
    setValue,
    watch,
    register,
    formState: { errors },
  } = form;
  const surveyType = watch("surveyType");
  const targetAudience = watch("targetAudience");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Classification</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Survey Type *</Label>
            <Select
              value={surveyType}
              onValueChange={(v) => setValue("surveyType", v as SurveyType)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SURVEY_TYPE_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors.surveyType?.message as string} />
          </div>
          <div className="space-y-2">
            <Label>Target Audience</Label>
            <Select
              value={targetAudience ?? ""}
              onValueChange={(v) =>
                setValue("targetAudience", v as TargetAudience, {
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select audience" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(TARGET_AUDIENCE_LABELS).map(
                  ([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        {targetAudience === "specific_department" && (
          <div className="space-y-2">
            <Label htmlFor="departmentId">Department ID *</Label>
            <Input
              id="departmentId"
              {...register("departmentId")}
              placeholder="Enter department ID"
            />
            <FieldError message={errors.departmentId?.message as string} />
          </div>
        )}

        {targetAudience === "specific_doctor" && (
          <div className="space-y-2">
            <Label htmlFor="doctorId">Doctor ID *</Label>
            <Input
              id="doctorId"
              {...register("doctorId")}
              placeholder="Enter doctor ID"
            />
            <FieldError message={errors.doctorId?.message as string} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Settings Section ────────────────────────────────────────────────────────

const SETTINGS_CONFIG = [
  {
    key: "isAnonymous" as const,
    label: "Anonymous Responses",
    desc: "Respondent identity is not recorded",
  },
  {
    key: "allowMultipleResponses" as const,
    label: "Allow Multiple Responses",
    desc: "Same user can submit more than once",
  },
  {
    key: "requiresAuthentication" as const,
    label: "Requires Authentication",
    desc: "User must be logged in to respond",
  },
  {
    key: "showProgress" as const,
    label: "Show Progress Bar",
    desc: "Display completion progress to respondent",
  },
  {
    key: "showQuestionNumbers" as const,
    label: "Show Question Numbers",
    desc: "Display question numbering",
  },
] as const;

export function SettingsSection({ form }: SectionProps): React.ReactElement {
  const { setValue, watch } = form;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {SETTINGS_CONFIG.map(({ key, label, desc }) => (
          <div key={key} className="flex items-center justify-between">
            <div>
              <Label htmlFor={key}>{label}</Label>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
            <Switch
              id={key}
              checked={watch(key)}
              onCheckedChange={(v) => setValue(key, v)}
            />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
