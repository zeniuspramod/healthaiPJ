/**
 * Survey Template Contract — Input Schemas & Validation
 * Location: apps/hospital/services/survey-template/survey-template.contract.ts
 * Requirements: 6.1-6.8, 4.5-4.9, 3.7
 *
 * Defines Zod enums, input schemas, refinements, and validation helpers
 * for Survey Template and Survey Question domains.
 */

import { z } from "zod";

// =============================================================================
// ENUMS
// =============================================================================

export const surveyTypeEnum = z.enum([
  "post_discharge",
  "post_opd",
  "general",
  "nps",
  "doctor_rating",
  "service_quality",
  "facility",
  "food",
]);
export type SurveyType = z.infer<typeof surveyTypeEnum>;

export const surveyStatusEnum = z.enum([
  "draft",
  "active",
  "paused",
  "completed",
  "archived",
]);
export type SurveyStatus = z.infer<typeof surveyStatusEnum>;

export const targetAudienceEnum = z.enum([
  "all_patients",
  "opd_patients",
  "ipd_patients",
  "specific_department",
  "specific_doctor",
]);
export type TargetAudience = z.infer<typeof targetAudienceEnum>;

export const triggerEventEnum = z.enum([
  "discharge",
  "appointment_complete",
  "lab_result_ready",
  "payment_complete",
]);
export type TriggerEvent = z.infer<typeof triggerEventEnum>;

export const questionTypeEnum = z.enum([
  "text",
  "textarea",
  "rating",
  "multiple_choice",
  "single_choice",
  "yes_no",
  "nps",
  "scale",
  "date",
  "email",
  "phone",
]);
export type QuestionType = z.infer<typeof questionTypeEnum>;

export const deliveryChannelEnum = z.enum([
  "sms",
  "email",
  "whatsapp",
  "in_app",
  "qr_code",
]);
export type DeliveryChannel = z.infer<typeof deliveryChannelEnum>;

export const conditionalOperatorEnum = z.enum([
  "equals",
  "not_equals",
  "contains",
  "greater_than",
  "less_than",
]);
export type ConditionalOperator = z.infer<typeof conditionalOperatorEnum>;

export const incentiveTypeEnum = z.enum([
  "discount",
  "cashback",
  "points",
  "gift",
]);
export type IncentiveType = z.infer<typeof incentiveTypeEnum>;

// =============================================================================
// STATUS TRANSITIONS
// =============================================================================

export const VALID_STATUS_TRANSITIONS: Record<SurveyStatus, SurveyStatus[]> = {
  draft: ["active"],
  active: ["paused", "completed", "archived"],
  paused: ["active", "archived"],
  completed: ["archived"],
  archived: [],
};

// =============================================================================
// CREATE SURVEY TEMPLATE SCHEMA
// =============================================================================

const surveyTemplateBaseSchema = z.object({
  name: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(200, "Name must not exceed 200 characters")
    .trim(),
  code: z
    .string()
    .min(2, "Code must be at least 2 characters")
    .max(50, "Code must not exceed 50 characters")
    .toUpperCase()
    .trim()
    .regex(
      /^[A-Z0-9_]+$/,
      "Code must contain only uppercase letters, numbers, and underscores",
    ),
  title: z
    .string()
    .min(1, "Title is required")
    .max(500, "Title must not exceed 500 characters")
    .trim(),
  description: z.string().max(2000).optional().nullable(),
  surveyType: surveyTypeEnum,
  targetAudience: targetAudienceEnum.optional().nullable(),
  departmentId: z.string().optional().nullable(),
  doctorId: z.string().optional().nullable(),
  isAnonymous: z.boolean().default(false),
  allowMultipleResponses: z.boolean().default(false),
  requiresAuthentication: z.boolean().default(true),
  showProgress: z.boolean().default(true),
  showQuestionNumbers: z.boolean().default(true),
  startDate: z.coerce.date().optional().nullable(),
  endDate: z.coerce.date().optional().nullable(),
  autoTrigger: z.boolean().default(false),
  triggerEvent: triggerEventEnum.optional().nullable(),
  triggerDelayHours: z.coerce.number().int().min(0).optional().nullable(),
  estimatedMinutes: z.coerce.number().int().positive().optional().nullable(),
  completionMessage: z.string().max(2000).optional().nullable(),
  redirectUrl: z.string().url().optional().nullable(),
  hasIncentive: z.boolean().default(false),
  incentiveType: incentiveTypeEnum.optional().nullable(),
  incentiveValue: z.coerce.number().positive().optional().nullable(),
  incentiveDescription: z.string().max(500).optional().nullable(),
  language: z.string().default("en"),
  deliveryChannels: z.array(deliveryChannelEnum).optional().nullable(),
});

function addTemplateRefinements<T extends z.ZodTypeAny>(schema: T) {
  return schema
    .refine(
      (d: z.infer<typeof surveyTemplateBaseSchema>) =>
        d.targetAudience !== "specific_department" || !!d.departmentId,
      {
        message:
          "Department ID is required when target audience is specific_department",
        path: ["departmentId"],
      },
    )
    .refine(
      (d: z.infer<typeof surveyTemplateBaseSchema>) =>
        d.targetAudience !== "specific_doctor" || !!d.doctorId,
      {
        message:
          "Doctor ID is required when target audience is specific_doctor",
        path: ["doctorId"],
      },
    )
    .refine(
      (d: z.infer<typeof surveyTemplateBaseSchema>) =>
        !d.autoTrigger || !!d.triggerEvent,
      {
        message: "Trigger event is required when auto-trigger is enabled",
        path: ["triggerEvent"],
      },
    )
    .refine(
      (d: z.infer<typeof surveyTemplateBaseSchema>) =>
        !d.hasIncentive || (!!d.incentiveType && d.incentiveValue != null),
      {
        message:
          "Incentive type and value are required when incentive is enabled",
        path: ["incentiveType"],
      },
    )
    .refine(
      (d: z.infer<typeof surveyTemplateBaseSchema>) =>
        !(d.startDate && d.endDate) || d.endDate! > d.startDate!,
      { message: "End date must be after start date", path: ["endDate"] },
    );
}

export const createSurveyTemplateRequestSchema = addTemplateRefinements(
  surveyTemplateBaseSchema,
);

// =============================================================================
// UPDATE SURVEY TEMPLATE SCHEMA (partial, code immutable)
// =============================================================================

export const updateSurveyTemplateRequestSchema = addTemplateRefinements(
  surveyTemplateBaseSchema.partial().omit({ code: true }),
);

// =============================================================================
// QUERY & STATUS SCHEMAS
// =============================================================================

export const querySurveyTemplateSchema = z.object({
  search: z.string().optional(),
  surveyType: surveyTypeEnum.optional(),
  status: surveyStatusEnum.optional(),
  targetAudience: targetAudienceEnum.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z
    .enum(["name", "code", "surveyType", "status", "createdAt", "updatedAt"])
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const statusTransitionRequestSchema = z.object({
  status: surveyStatusEnum,
});

// =============================================================================
// SURVEY QUESTION SCHEMAS
// =============================================================================

export const showIfConditionSchema = z.object({
  questionId: z.string(),
  operator: conditionalOperatorEnum,
  value: z.union([z.string(), z.number(), z.boolean()]),
});

const questionBaseSchema = z.object({
  questionText: z.string().min(1, "Question text is required").max(2000).trim(),
  questionType: questionTypeEnum,
  displayOrder: z.coerce.number().int().min(0).optional(),
  isRequired: z.boolean().default(false),
  isVisible: z.boolean().default(true),
  options: z.array(z.string()).optional().nullable(),
  ratingMin: z.coerce.number().int().optional().nullable(),
  ratingMax: z.coerce.number().int().optional().nullable(),
  ratingStep: z.coerce.number().int().positive().optional().nullable(),
  ratingLabels: z.record(z.string(), z.string()).optional().nullable(),
  scaleMin: z.coerce.number().int().optional().nullable(),
  scaleMax: z.coerce.number().int().optional().nullable(),
  scaleStep: z.coerce.number().int().positive().optional().nullable(),
  scaleLabels: z.record(z.string(), z.string()).optional().nullable(),
  validationRules: z.record(z.string(), z.unknown()).optional().nullable(),
  errorMessage: z.string().max(500).optional().nullable(),
  dependsOn: z.string().optional().nullable(),
  showIfCondition: showIfConditionSchema.optional().nullable(),
  helpText: z.string().max(1000).optional().nullable(),
  placeholder: z.string().max(200).optional().nullable(),
});

function addQuestionRefinements<T extends z.ZodTypeAny>(schema: T) {
  return schema
    .refine(
      (d: z.infer<typeof questionBaseSchema>) => {
        if (
          d.questionType === "multiple_choice" ||
          d.questionType === "single_choice"
        ) {
          return !!d.options && d.options.length >= 2;
        }
        return true;
      },
      {
        message:
          "Multiple choice and single choice questions require at least 2 options",
        path: ["options"],
      },
    )
    .refine(
      (d: z.infer<typeof questionBaseSchema>) => {
        if (
          d.questionType === "rating" &&
          d.ratingMin != null &&
          d.ratingMax != null
        ) {
          return d.ratingMin < d.ratingMax;
        }
        return true;
      },
      {
        message: "Rating minimum must be less than rating maximum",
        path: ["ratingMax"],
      },
    )
    .refine(
      (d: z.infer<typeof questionBaseSchema>) => {
        if (
          d.questionType === "scale" &&
          d.scaleMin != null &&
          d.scaleMax != null
        ) {
          return d.scaleMin < d.scaleMax;
        }
        return true;
      },
      {
        message: "Scale minimum must be less than scale maximum",
        path: ["scaleMax"],
      },
    );
}

export const createSurveyQuestionRequestSchema =
  addQuestionRefinements(questionBaseSchema);
export const updateSurveyQuestionRequestSchema = addQuestionRefinements(
  questionBaseSchema.partial(),
);

export const reorderQuestionsRequestSchema = z.object({
  questions: z
    .array(
      z.object({
        id: z.string(),
        displayOrder: z.coerce.number().int().min(0),
      }),
    )
    .min(1, "At least one question order is required"),
});

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type CreateSurveyTemplateRequest = z.infer<
  typeof createSurveyTemplateRequestSchema
>;
export type UpdateSurveyTemplateRequest = z.infer<
  typeof updateSurveyTemplateRequestSchema
>;
export type QuerySurveyTemplateParams = z.infer<
  typeof querySurveyTemplateSchema
>;
export type StatusTransitionRequest = z.infer<
  typeof statusTransitionRequestSchema
>;
export type CreateSurveyQuestionRequest = z.infer<
  typeof createSurveyQuestionRequestSchema
>;
export type UpdateSurveyQuestionRequest = z.infer<
  typeof updateSurveyQuestionRequestSchema
>;
export type ReorderQuestionsRequest = z.infer<
  typeof reorderQuestionsRequestSchema
>;
export type ShowIfCondition = z.infer<typeof showIfConditionSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

export function validateCreateSurveyTemplateRequest(
  data: unknown,
): CreateSurveyTemplateRequest {
  return createSurveyTemplateRequestSchema.parse(data);
}

export function validateUpdateSurveyTemplateRequest(
  data: unknown,
): UpdateSurveyTemplateRequest {
  return updateSurveyTemplateRequestSchema.parse(data);
}

export function validateQuerySurveyTemplateParams(
  data: unknown,
): QuerySurveyTemplateParams {
  return querySurveyTemplateSchema.parse(data);
}

export function validateStatusTransitionRequest(
  data: unknown,
): StatusTransitionRequest {
  return statusTransitionRequestSchema.parse(data);
}

export function validateCreateSurveyQuestionRequest(
  data: unknown,
): CreateSurveyQuestionRequest {
  return createSurveyQuestionRequestSchema.parse(data);
}

export function validateUpdateSurveyQuestionRequest(
  data: unknown,
): UpdateSurveyQuestionRequest {
  return updateSurveyQuestionRequestSchema.parse(data);
}

export function validateReorderQuestionsRequest(
  data: unknown,
): ReorderQuestionsRequest {
  return reorderQuestionsRequestSchema.parse(data);
}
