/**
 * Survey Question Service
 * Location: apps/hospital/services/survey-template/survey-question.service.ts
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 5.1, 5.2, 5.3, 8.4
 *
 * Business logic for Survey Question CRUD, type-specific validation,
 * conditional logic validation, and reordering.
 * Follows the consent template service pattern with static class methods.
 */

import { SurveyQuestionRepository } from "./survey-question.repository";
import { SurveyTemplateRepository } from "./survey-template.repository";
import {
  questionNotFoundError,
  templateNotFoundError,
  hasDependentsError,
  invalidOptionsError,
  invalidRatingRangeError,
  invalidScaleRangeError,
  invalidConditionError,
  invalidDependencyError,
} from "./survey-template.errors";
import {
  conditionalOperatorEnum,
  type CreateSurveyQuestionRequest,
  type UpdateSurveyQuestionRequest,
  type ReorderQuestionsRequest,
} from "./survey-template.contract";
import type { SurveyQuestionResponse } from "./survey-template.responses";
import { AuditLogger, AuditResource } from "@/lib/security";

// =============================================================================
// CONSTANTS
// =============================================================================

const API_ENDPOINT = "/api/v1/survey-template";
const AUDIT_IP = "server";
const MIN_OPTIONS_COUNT = 2;
const CHOICE_TYPES = new Set(["multiple_choice", "single_choice"]);
const VALID_OPERATORS = new Set(conditionalOperatorEnum.options);

// =============================================================================
// SERVICE CLASS
// =============================================================================

export class SurveyQuestionService {
  /** Create a new survey question — Req: 4.1, 4.5–4.9, 5.1, 5.2, 8.4 */
  static async create(
    tenantId: string,
    userId: string,
    surveyId: string,
    data: CreateSurveyQuestionRequest,
  ): Promise<SurveyQuestionResponse> {
    await SurveyQuestionService.verifySurveyExists(tenantId, surveyId);
    SurveyQuestionService.validateTypeConstraints(data.questionType, data);
    await SurveyQuestionService.validateConditionalLogic(
      tenantId,
      surveyId,
      data,
    );

    const question = await SurveyQuestionRepository.create(
      tenantId,
      surveyId,
      data,
    );

    await SurveyQuestionService.logWrite(
      tenantId,
      userId,
      question.id,
      "create",
      {
        surveyId,
        questionType: data.questionType,
      },
    );

    return question;
  }

  /** Update an existing survey question — Req: 4.2, 4.5–4.7, 5.1, 5.2, 8.4 */
  static async update(
    tenantId: string,
    userId: string,
    questionId: string,
    data: UpdateSurveyQuestionRequest,
  ): Promise<SurveyQuestionResponse> {
    const existing = await SurveyQuestionService.verifyQuestionExists(
      tenantId,
      questionId,
    );

    const effectiveType = data.questionType ?? existing.questionType;
    SurveyQuestionService.validateTypeConstraintsForUpdate(
      effectiveType,
      data,
      existing,
    );
    await SurveyQuestionService.validateConditionalLogic(
      tenantId,
      existing.surveyId,
      data,
    );

    const question = await SurveyQuestionRepository.update(
      tenantId,
      questionId,
      data,
    );

    await SurveyQuestionService.logWrite(
      tenantId,
      userId,
      questionId,
      "update",
      undefined,
      {
        changedFields: Object.keys(data),
      },
    );

    return question;
  }

  /** Delete a survey question — Req: 4.3, 5.3, 8.4 */
  static async delete(
    tenantId: string,
    userId: string,
    questionId: string,
  ): Promise<void> {
    const existing = await SurveyQuestionService.verifyQuestionExists(
      tenantId,
      questionId,
    );

    const dependents = await SurveyQuestionRepository.getDependents(
      tenantId,
      questionId,
    );
    if (dependents.length > 0) {
      throw hasDependentsError(
        questionId,
        dependents.map((d) => d.id),
      );
    }

    await SurveyQuestionRepository.delete(tenantId, questionId);
    await SurveyQuestionRepository.resequenceAfterDelete(
      tenantId,
      existing.surveyId,
    );

    await SurveyQuestionService.logWrite(
      tenantId,
      userId,
      questionId,
      "delete",
      undefined,
      {
        oldValues: {
          surveyId: existing.surveyId,
          questionType: existing.questionType,
        },
      },
    );
  }

  /** Reorder questions within a survey — Req: 4.4, 8.4 */
  static async reorder(
    tenantId: string,
    userId: string,
    surveyId: string,
    orders: ReorderQuestionsRequest,
  ): Promise<void> {
    await SurveyQuestionService.verifySurveyExists(tenantId, surveyId);

    await SurveyQuestionRepository.reorder(
      tenantId,
      surveyId,
      orders.questions,
    );

    await SurveyQuestionService.logWrite(tenantId, userId, surveyId, "update", {
      operation: "reorder",
      questionCount: orders.questions.length,
    });
  }

  // ===========================================================================
  // PRIVATE VALIDATION HELPERS
  // ===========================================================================

  private static async verifySurveyExists(
    tenantId: string,
    surveyId: string,
  ): Promise<void> {
    const survey = await SurveyTemplateRepository.getById(tenantId, surveyId);
    if (!survey) {
      throw templateNotFoundError(surveyId);
    }
  }

  private static async verifyQuestionExists(
    tenantId: string,
    questionId: string,
  ): Promise<SurveyQuestionResponse> {
    const question = await SurveyQuestionRepository.getById(
      tenantId,
      questionId,
    );
    if (!question) {
      throw questionNotFoundError(questionId);
    }
    return question;
  }

  /** Validate question type constraints for creation — Req: 4.5, 4.6, 4.7 */
  private static validateTypeConstraints(
    questionType: string,
    data: CreateSurveyQuestionRequest,
  ): void {
    if (CHOICE_TYPES.has(questionType)) {
      if (!data.options || data.options.length < MIN_OPTIONS_COUNT) {
        throw invalidOptionsError();
      }
    }
    if (
      questionType === "rating" &&
      data.ratingMin != null &&
      data.ratingMax != null
    ) {
      if (data.ratingMin >= data.ratingMax) {
        throw invalidRatingRangeError();
      }
    }
    if (
      questionType === "scale" &&
      data.scaleMin != null &&
      data.scaleMax != null
    ) {
      if (data.scaleMin >= data.scaleMax) {
        throw invalidScaleRangeError();
      }
    }
  }

  /** Validate question type constraints for update, merging with existing — Req: 4.5, 4.6, 4.7 */
  private static validateTypeConstraintsForUpdate(
    effectiveType: string,
    data: UpdateSurveyQuestionRequest,
    existing: SurveyQuestionResponse,
  ): void {
    if (CHOICE_TYPES.has(effectiveType)) {
      const options =
        data.options !== undefined ? data.options : existing.options;
      if (
        !options ||
        !Array.isArray(options) ||
        options.length < MIN_OPTIONS_COUNT
      ) {
        throw invalidOptionsError();
      }
    }
    SurveyQuestionService.validateRatingRangeForUpdate(
      effectiveType,
      data,
      existing,
    );
    SurveyQuestionService.validateScaleRangeForUpdate(
      effectiveType,
      data,
      existing,
    );
  }

  private static validateRatingRangeForUpdate(
    effectiveType: string,
    data: UpdateSurveyQuestionRequest,
    existing: SurveyQuestionResponse,
  ): void {
    if (effectiveType !== "rating") return;
    const ratingMin = data.ratingMin ?? existing.ratingMin;
    const ratingMax = data.ratingMax ?? existing.ratingMax;
    if (ratingMin != null && ratingMax != null && ratingMin >= ratingMax) {
      throw invalidRatingRangeError();
    }
  }

  private static validateScaleRangeForUpdate(
    effectiveType: string,
    data: UpdateSurveyQuestionRequest,
    existing: SurveyQuestionResponse,
  ): void {
    if (effectiveType !== "scale") return;
    const scaleMin = data.scaleMin ?? existing.scaleMin;
    const scaleMax = data.scaleMax ?? existing.scaleMax;
    if (scaleMin != null && scaleMax != null && scaleMin >= scaleMax) {
      throw invalidScaleRangeError();
    }
  }

  /** Validate conditional logic (dependsOn + showIfCondition) — Req: 5.1, 5.2 */
  private static async validateConditionalLogic(
    tenantId: string,
    surveyId: string,
    data: CreateSurveyQuestionRequest | UpdateSurveyQuestionRequest,
  ): Promise<void> {
    if (data.dependsOn) {
      await SurveyQuestionService.validateDependency(
        tenantId,
        surveyId,
        data.dependsOn,
        data.displayOrder,
      );
    }
    if (data.showIfCondition) {
      await SurveyQuestionService.validateShowIfCondition(
        tenantId,
        surveyId,
        data.showIfCondition,
      );
    }
  }

  private static async validateDependency(
    tenantId: string,
    surveyId: string,
    dependsOnId: string,
    currentDisplayOrder?: number | null,
  ): Promise<void> {
    const depQuestion = await SurveyQuestionRepository.getById(
      tenantId,
      dependsOnId,
    );
    if (!depQuestion || depQuestion.surveyId !== surveyId) {
      throw invalidDependencyError(
        "Referenced question does not exist in this survey",
      );
    }
    if (
      currentDisplayOrder != null &&
      depQuestion.displayOrder >= currentDisplayOrder
    ) {
      throw invalidDependencyError(
        "Dependent question must have a lower display order",
      );
    }
  }

  private static async validateShowIfCondition(
    tenantId: string,
    surveyId: string,
    condition: { questionId: string; operator: string; value: unknown },
  ): Promise<void> {
    const refQuestion = await SurveyQuestionRepository.getById(
      tenantId,
      condition.questionId,
    );
    if (!refQuestion || refQuestion.surveyId !== surveyId) {
      throw invalidConditionError(
        "Referenced question does not exist in this survey",
      );
    }
    if (
      !VALID_OPERATORS.has(
        condition.operator as typeof conditionalOperatorEnum._type,
      )
    ) {
      throw invalidConditionError(
        `Unsupported operator: ${condition.operator}`,
      );
    }
  }

  // ===========================================================================
  // PRIVATE AUDIT HELPER
  // ===========================================================================

  private static async logWrite(
    tenantId: string,
    userId: string,
    resourceId: string,
    operation: "create" | "update" | "delete",
    newValues?: Record<string, unknown>,
    extra?: { changedFields?: string[]; oldValues?: Record<string, unknown> },
  ): Promise<void> {
    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.SURVEY_TEMPLATE,
      resourceId,
      operation,
      endpoint: API_ENDPOINT,
      ipAddress: AUDIT_IP,
      newValues,
      changedFields: extra?.changedFields,
      oldValues: extra?.oldValues,
    });
  }
}
