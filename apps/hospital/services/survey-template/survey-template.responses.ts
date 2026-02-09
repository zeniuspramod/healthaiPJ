/**
 * Survey Template Response Schemas & Display Labels
 * Location: apps/hospital/services/survey-template/survey-template.responses.ts
 * Requirements: 1.2, 1.3, 2.6
 *
 * Defines response schemas for API output and display label maps for UI.
 * Split from contract.ts to keep files under 300 lines.
 */

import { z } from "zod";

import type {
  DeliveryChannel,
  QuestionType,
  SurveyStatus,
  SurveyType,
  TargetAudience,
  TriggerEvent,
} from "./survey-template.contract";

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

export const surveyQuestionResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  surveyId: z.string(),
  questionText: z.string(),
  questionType: z.string(),
  displayOrder: z.number(),
  isRequired: z.boolean(),
  isVisible: z.boolean(),
  options: z.unknown().nullable(),
  ratingMin: z.number().nullable(),
  ratingMax: z.number().nullable(),
  ratingStep: z.number().nullable(),
  ratingLabels: z.unknown().nullable(),
  scaleMin: z.number().nullable(),
  scaleMax: z.number().nullable(),
  scaleStep: z.number().nullable(),
  scaleLabels: z.unknown().nullable(),
  validationRules: z.unknown().nullable(),
  errorMessage: z.string().nullable(),
  dependsOn: z.string().nullable(),
  showIfCondition: z.unknown().nullable(),
  helpText: z.string().nullable(),
  placeholder: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const surveyTemplateResponseSchema = z.object({
  id: z.string(),
  tenantId: z.string(),
  name: z.string(),
  code: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  surveyType: z.string(),
  targetAudience: z.string().nullable(),
  departmentId: z.string().nullable(),
  doctorId: z.string().nullable(),
  status: z.string(),
  isActive: z.boolean(),
  isAnonymous: z.boolean(),
  allowMultipleResponses: z.boolean(),
  requiresAuthentication: z.boolean(),
  showProgress: z.boolean(),
  showQuestionNumbers: z.boolean(),
  startDate: z.date().nullable(),
  endDate: z.date().nullable(),
  autoTrigger: z.boolean(),
  triggerEvent: z.string().nullable(),
  triggerDelayHours: z.number().nullable(),
  estimatedMinutes: z.number().nullable(),
  completionMessage: z.string().nullable(),
  redirectUrl: z.string().nullable(),
  hasIncentive: z.boolean(),
  incentiveType: z.string().nullable(),
  incentiveValue: z.number().nullable(),
  incentiveDescription: z.string().nullable(),
  language: z.string(),
  deliveryChannels: z.array(z.string()).nullable(),
  version: z.number(),
  questionCount: z.number(),
  responseCount: z.number(),
  questions: z.array(surveyQuestionResponseSchema).optional(),
  createdBy: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const surveyTemplateListResponseSchema = z.object({
  data: z.array(surveyTemplateResponseSchema),
  pagination: z.object({
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasNext: z.boolean(),
    hasPrevious: z.boolean(),
  }),
});

// =============================================================================
// RESPONSE TYPE EXPORTS
// =============================================================================

export type SurveyTemplateResponse = z.infer<
  typeof surveyTemplateResponseSchema
>;
export type SurveyTemplateListResponse = z.infer<
  typeof surveyTemplateListResponseSchema
>;
export type SurveyQuestionResponse = z.infer<
  typeof surveyQuestionResponseSchema
>;

// =============================================================================
// DISPLAY LABEL MAPS
// =============================================================================

export const SURVEY_TYPE_LABELS: Record<SurveyType, string> = {
  post_discharge: "Post Discharge",
  post_opd: "Post OPD",
  general: "General",
  nps: "NPS",
  doctor_rating: "Doctor Rating",
  service_quality: "Service Quality",
  facility: "Facility",
  food: "Food",
};

export const SURVEY_STATUS_LABELS: Record<SurveyStatus, string> = {
  draft: "Draft",
  active: "Active",
  paused: "Paused",
  completed: "Completed",
  archived: "Archived",
};

export const TARGET_AUDIENCE_LABELS: Record<TargetAudience, string> = {
  all_patients: "All Patients",
  opd_patients: "OPD Patients",
  ipd_patients: "IPD Patients",
  specific_department: "Specific Department",
  specific_doctor: "Specific Doctor",
};

export const TRIGGER_EVENT_LABELS: Record<TriggerEvent, string> = {
  discharge: "Patient Discharge",
  appointment_complete: "Appointment Complete",
  lab_result_ready: "Lab Result Ready",
  payment_complete: "Payment Complete",
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  text: "Text",
  textarea: "Text Area",
  rating: "Rating",
  multiple_choice: "Multiple Choice",
  single_choice: "Single Choice",
  yes_no: "Yes/No",
  nps: "NPS",
  scale: "Scale",
  date: "Date",
  email: "Email",
  phone: "Phone",
};

export const DELIVERY_CHANNEL_LABELS: Record<DeliveryChannel, string> = {
  sms: "SMS",
  email: "Email",
  whatsapp: "WhatsApp",
  in_app: "In-App Notification",
  qr_code: "QR Code",
};
