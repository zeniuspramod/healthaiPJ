/**
 * Survey Template Service - Barrel Export
 * Location: apps/hospital/services/survey-template/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types, labels).
 * Repository and Service must be imported directly in API routes.
 */

// Contract exports (client-safe)
export {
  // Enums
  surveyTypeEnum,
  surveyStatusEnum,
  targetAudienceEnum,
  triggerEventEnum,
  questionTypeEnum,
  deliveryChannelEnum,
  conditionalOperatorEnum,
  incentiveTypeEnum,
  // Schemas
  createSurveyTemplateRequestSchema,
  updateSurveyTemplateRequestSchema,
  querySurveyTemplateSchema,
  statusTransitionRequestSchema,
  createSurveyQuestionRequestSchema,
  updateSurveyQuestionRequestSchema,
  reorderQuestionsRequestSchema,
  showIfConditionSchema,
  // Types
  type SurveyType,
  type SurveyStatus,
  type TargetAudience,
  type TriggerEvent,
  type QuestionType,
  type DeliveryChannel,
  type ConditionalOperator,
  type IncentiveType,
  type CreateSurveyTemplateRequest,
  type UpdateSurveyTemplateRequest,
  type QuerySurveyTemplateParams,
  type StatusTransitionRequest,
  type CreateSurveyQuestionRequest,
  type UpdateSurveyQuestionRequest,
  type ReorderQuestionsRequest,
  type ShowIfCondition,
  // Validation helpers
  validateCreateSurveyTemplateRequest,
  validateUpdateSurveyTemplateRequest,
  validateQuerySurveyTemplateParams,
  validateStatusTransitionRequest,
  validateCreateSurveyQuestionRequest,
  validateUpdateSurveyQuestionRequest,
  validateReorderQuestionsRequest,
  // Status transitions
  VALID_STATUS_TRANSITIONS,
} from "./survey-template.contract";

// Response schemas and display labels (client-safe)
export {
  surveyTemplateResponseSchema,
  surveyTemplateListResponseSchema,
  surveyQuestionResponseSchema,
  type SurveyTemplateResponse,
  type SurveyTemplateListResponse,
  type SurveyQuestionResponse,
  SURVEY_TYPE_LABELS,
  SURVEY_STATUS_LABELS,
  TARGET_AUDIENCE_LABELS,
  TRIGGER_EVENT_LABELS,
  QUESTION_TYPE_LABELS,
  DELIVERY_CHANNEL_LABELS,
} from "./survey-template.responses";

// Error exports (client-safe)
export {
  SurveyTemplateErrorCodes,
  SurveyTemplateError,
  isSurveyTemplateError,
  type SurveyTemplateErrorCode,
} from "./survey-template.errors";
