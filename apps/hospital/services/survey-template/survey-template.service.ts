/**
 * Survey Template Service
 * Location: apps/hospital/services/survey-template/survey-template.service.ts
 * Requirements: 1.1, 1.4, 1.5, 1.6, 1.7, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 6.4, 6.5, 6.6, 6.7, 6.8, 8.4
 *
 * Business logic for Survey Template CRUD and status lifecycle management.
 * Follows the consent template service pattern with static class methods.
 */

import { SurveyTemplateRepository } from "./survey-template.repository";
import {
  templateNotFoundError,
  codeExistsError,
  hasResponsesError,
  invalidStatusTransitionError,
  noQuestionsError,
  invalidDateRangeError,
  invalidTargetError,
  invalidTriggerError,
  invalidIncentiveError,
} from "./survey-template.errors";
import {
  VALID_STATUS_TRANSITIONS,
  type CreateSurveyTemplateRequest,
  type UpdateSurveyTemplateRequest,
  type QuerySurveyTemplateParams,
  type SurveyStatus,
} from "./survey-template.contract";
import type {
  SurveyTemplateResponse,
  SurveyTemplateListResponse,
} from "./survey-template.responses";
import { AuditLogger, AuditResource } from "@/lib/security";

// =============================================================================
// CONSTANTS
// =============================================================================

const API_ENDPOINT = "/api/v1/survey-template";
const AUDIT_IP = "server";
const ARCHIVED_STATUS: SurveyStatus = "archived";
const DRAFT_STATUS: SurveyStatus = "draft";
const ACTIVE_STATUS: SurveyStatus = "active";
const MIN_QUESTIONS_FOR_ACTIVATION = 1;

// =============================================================================
// SERVICE CLASS
// =============================================================================

export class SurveyTemplateService {
  /**
   * Create a new survey template
   * Requirements: 1.1, 1.7, 3.1, 6.4, 6.5, 6.6, 6.7, 6.8
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateSurveyTemplateRequest,
  ): Promise<SurveyTemplateResponse> {
    await SurveyTemplateService.validateCodeUniqueness(tenantId, data.code);
    SurveyTemplateService.validateDateRange(data.startDate, data.endDate);
    SurveyTemplateService.validateConditionalFields(data);

    const template = await SurveyTemplateRepository.create(
      tenantId,
      userId,
      data,
    );

    await SurveyTemplateService.logWrite(
      tenantId,
      userId,
      template.id,
      "create",
      {
        code: data.code,
        surveyType: data.surveyType,
      },
    );

    return template;
  }

  /**
   * Get survey template by ID
   * Requirements: 1.3
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<SurveyTemplateResponse> {
    const template = await SurveyTemplateRepository.getById(tenantId, id);
    if (!template) {
      throw templateNotFoundError(id);
    }
    return template;
  }

  /**
   * List survey templates with pagination and filters
   * Requirements: 1.2
   */
  static async list(
    tenantId: string,
    params: QuerySurveyTemplateParams,
  ): Promise<SurveyTemplateListResponse> {
    return SurveyTemplateRepository.list(tenantId, params);
  }

  /**
   * Update an existing survey template
   * Requirements: 1.4, 6.4, 6.5, 6.6, 6.7, 6.8
   */
  static async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateSurveyTemplateRequest,
  ): Promise<SurveyTemplateResponse> {
    const existing = await SurveyTemplateService.verifyExists(tenantId, id);

    SurveyTemplateService.validateDateRangeWithExisting(data, existing);
    SurveyTemplateService.validateConditionalFields(data);

    const template = await SurveyTemplateRepository.update(tenantId, id, data);

    await SurveyTemplateService.logWrite(
      tenantId,
      userId,
      id,
      "update",
      undefined,
      {
        changedFields: Object.keys(data),
      },
    );

    return template;
  }

  /**
   * Delete a survey template
   * Requirements: 1.5, 1.6
   */
  static async delete(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    const existing = await SurveyTemplateService.verifyExists(tenantId, id);

    const responseCount = await SurveyTemplateRepository.getResponseCount(
      tenantId,
      id,
    );
    if (responseCount > 0) {
      throw hasResponsesError(id, responseCount);
    }

    await SurveyTemplateRepository.delete(tenantId, id);

    await SurveyTemplateService.logWrite(
      tenantId,
      userId,
      id,
      "delete",
      undefined,
      {
        oldValues: { code: existing.code, surveyType: existing.surveyType },
      },
    );
  }

  /**
   * Transition survey template status
   * Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
   */
  static async transitionStatus(
    tenantId: string,
    userId: string,
    id: string,
    newStatus: SurveyStatus,
  ): Promise<SurveyTemplateResponse> {
    const existing = await SurveyTemplateService.verifyExists(tenantId, id);
    const currentStatus = existing.status as SurveyStatus;

    SurveyTemplateService.validateStatusTransition(currentStatus, newStatus);
    await SurveyTemplateService.validateActivationRequirements(
      tenantId,
      id,
      currentStatus,
      newStatus,
    );

    const updateData: Record<string, unknown> = { status: newStatus };
    if (newStatus === ARCHIVED_STATUS) {
      updateData.isActive = false;
    }

    const template = await SurveyTemplateRepository.update(
      tenantId,
      id,
      updateData,
    );

    await SurveyTemplateService.logWrite(tenantId, userId, id, "update", {
      previousStatus: currentStatus,
      newStatus,
    });

    return template;
  }

  // ===========================================================================
  // PRIVATE VALIDATION HELPERS
  // ===========================================================================

  private static async validateCodeUniqueness(
    tenantId: string,
    code: string,
  ): Promise<void> {
    const exists = await SurveyTemplateRepository.codeExists(tenantId, code);
    if (exists) {
      throw codeExistsError(code);
    }
  }

  private static validateDateRange(
    startDate?: Date | null,
    endDate?: Date | null,
  ): void {
    if (startDate && endDate && endDate <= startDate) {
      throw invalidDateRangeError();
    }
  }

  private static validateDateRangeWithExisting(
    data: UpdateSurveyTemplateRequest,
    existing: SurveyTemplateResponse,
  ): void {
    const startDate = data.startDate ?? existing.startDate;
    const endDate = data.endDate ?? existing.endDate;
    SurveyTemplateService.validateDateRange(startDate, endDate);
  }

  private static validateConditionalFields(
    data: CreateSurveyTemplateRequest | UpdateSurveyTemplateRequest,
  ): void {
    SurveyTemplateService.validateTargetAudience(data);
    SurveyTemplateService.validateTrigger(data);
    SurveyTemplateService.validateIncentive(data);
  }

  private static validateTargetAudience(
    data: CreateSurveyTemplateRequest | UpdateSurveyTemplateRequest,
  ): void {
    if (data.targetAudience === "specific_department" && !data.departmentId) {
      throw invalidTargetError("specific_department");
    }
    if (data.targetAudience === "specific_doctor" && !data.doctorId) {
      throw invalidTargetError("specific_doctor");
    }
  }

  private static validateTrigger(
    data: CreateSurveyTemplateRequest | UpdateSurveyTemplateRequest,
  ): void {
    if (data.autoTrigger && !data.triggerEvent) {
      throw invalidTriggerError();
    }
  }

  private static validateIncentive(
    data: CreateSurveyTemplateRequest | UpdateSurveyTemplateRequest,
  ): void {
    if (
      data.hasIncentive &&
      (!data.incentiveType || data.incentiveValue == null)
    ) {
      throw invalidIncentiveError();
    }
  }

  private static validateStatusTransition(
    currentStatus: SurveyStatus,
    newStatus: SurveyStatus,
  ): void {
    const allowed = VALID_STATUS_TRANSITIONS[currentStatus] ?? [];
    if (!allowed.includes(newStatus)) {
      throw invalidStatusTransitionError(currentStatus, newStatus, allowed);
    }
  }

  private static async validateActivationRequirements(
    tenantId: string,
    id: string,
    currentStatus: SurveyStatus,
    newStatus: SurveyStatus,
  ): Promise<void> {
    if (currentStatus === DRAFT_STATUS && newStatus === ACTIVE_STATUS) {
      const questionCount = await SurveyTemplateRepository.getQuestionCount(
        tenantId,
        id,
      );
      if (questionCount < MIN_QUESTIONS_FOR_ACTIVATION) {
        throw noQuestionsError(id);
      }
    }
  }

  private static async verifyExists(
    tenantId: string,
    id: string,
  ): Promise<SurveyTemplateResponse> {
    const template = await SurveyTemplateRepository.getById(tenantId, id);
    if (!template) {
      throw templateNotFoundError(id);
    }
    return template;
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
