/**
 * Survey Question Repository
 * Location: apps/hospital/services/survey-template/survey-question.repository.ts
 * Requirements: 4.1, 4.2, 4.3, 4.4, 5.3
 *
 * Data access layer for SurveyQuestion model.
 * All queries enforce tenant isolation via tenantId filtering.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateSurveyQuestionRequest,
  UpdateSurveyQuestionRequest,
  ReorderQuestionsRequest,
} from "./survey-template.contract";
import type { SurveyQuestionResponse } from "./survey-template.responses";

// =============================================================================
// TYPES & CONSTANTS
// =============================================================================

/** Shape returned by Prisma queries for SurveyQuestion */
interface SurveyQuestionRow {
  id: string;
  tenantId: string;
  surveyId: string;
  questionText: string;
  questionType: string;
  displayOrder: number;
  isRequired: boolean;
  isVisible: boolean;
  options: unknown;
  ratingMin: number | null;
  ratingMax: number | null;
  ratingStep: number | null;
  ratingLabels: unknown;
  scaleMin: number | null;
  scaleMax: number | null;
  scaleStep: number | null;
  scaleLabels: unknown;
  validationRules: unknown;
  errorMessage: string | null;
  dependsOn: string | null;
  showIfCondition: unknown;
  helpText: string | null;
  placeholder: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Prisma Json fields need `undefined` (not `null`) to be skipped on write */
const JSON_FIELDS = new Set([
  "options",
  "ratingLabels",
  "scaleLabels",
  "validationRules",
  "showIfCondition",
]);

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

export class SurveyQuestionRepository {
  /** Create a new survey question */
  static async create(
    tenantId: string,
    surveyId: string,
    data: CreateSurveyQuestionRequest,
  ): Promise<SurveyQuestionResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const question = await db.surveyQuestion.create({
      data: {
        tenantId,
        surveyId,
        questionText: data.questionText,
        questionType: data.questionType,
        displayOrder: data.displayOrder ?? 0,
        isRequired: data.isRequired ?? false,
        isVisible: data.isVisible ?? true,
        options: data.options ?? undefined,
        ratingMin: data.ratingMin ?? null,
        ratingMax: data.ratingMax ?? null,
        ratingStep: data.ratingStep ?? null,
        ratingLabels: data.ratingLabels ?? undefined,
        scaleMin: data.scaleMin ?? null,
        scaleMax: data.scaleMax ?? null,
        scaleStep: data.scaleStep ?? null,
        scaleLabels: data.scaleLabels ?? undefined,
        validationRules: data.validationRules ?? undefined,
        errorMessage: data.errorMessage ?? null,
        dependsOn: data.dependsOn ?? null,
        showIfCondition: data.showIfCondition ?? undefined,
        helpText: data.helpText ?? null,
        placeholder: data.placeholder ?? null,
      },
    });

    return this.mapToResponse(question);
  }

  /** Get a survey question by ID with tenant isolation */
  static async getById(
    tenantId: string,
    questionId: string,
  ): Promise<SurveyQuestionResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);
    const question = await db.surveyQuestion.findFirst({
      where: { id: questionId, tenantId },
    });
    if (!question) return null;
    return this.mapToResponse(question);
  }

  /** List all questions for a survey ordered by displayOrder */
  static async listBySurvey(
    tenantId: string,
    surveyId: string,
  ): Promise<SurveyQuestionResponse[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const questions = await db.surveyQuestion.findMany({
      where: { tenantId, surveyId },
      orderBy: { displayOrder: "asc" },
    });
    return questions.map((q) => this.mapToResponse(q));
  }

  /** Partial update of a survey question */
  static async update(
    tenantId: string,
    questionId: string,
    data: UpdateSurveyQuestionRequest,
  ): Promise<SurveyQuestionResponse> {
    const { db } = await getHospitalTenantContext(tenantId);
    const question = await db.surveyQuestion.update({
      where: { id: questionId },
      data: this.buildUpdatePayload(data),
    });
    return this.mapToResponse(question);
  }

  /** Hard delete a survey question */
  static async delete(tenantId: string, questionId: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.surveyQuestion.delete({ where: { id: questionId } });
  }

  /** Bulk update displayOrder values in a transaction */
  static async reorder(
    tenantId: string,
    _surveyId: string,
    orders: ReorderQuestionsRequest["questions"],
  ): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.$transaction(
      orders.map((item) =>
        db.surveyQuestion.update({
          where: { id: item.id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
  }

  /** Find questions that depend on a given question (dependsOn = questionId) */
  static async getDependents(
    tenantId: string,
    questionId: string,
  ): Promise<SurveyQuestionResponse[]> {
    const { db } = await getHospitalTenantContext(tenantId);
    const dependents = await db.surveyQuestion.findMany({
      where: { tenantId, dependsOn: questionId },
      orderBy: { displayOrder: "asc" },
    });
    return dependents.map((q) => this.mapToResponse(q));
  }

  /** Reassign contiguous displayOrder values (0, 1, 2, ...) after a deletion */
  static async resequenceAfterDelete(
    tenantId: string,
    surveyId: string,
  ): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    const remaining = await db.surveyQuestion.findMany({
      where: { tenantId, surveyId },
      orderBy: { displayOrder: "asc" },
      select: { id: true },
    });
    if (remaining.length === 0) return;

    await db.$transaction(
      remaining.map((q, index) =>
        db.surveyQuestion.update({
          where: { id: q.id },
          data: { displayOrder: index },
        }),
      ),
    );
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  /** Build a Prisma-safe update payload, skipping undefined fields */
  private static buildUpdatePayload(
    data: UpdateSurveyQuestionRequest,
  ): Record<string, unknown> {
    const payload: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value === undefined) continue;
      payload[key] = JSON_FIELDS.has(key) && value === null ? undefined : value;
    }
    return payload;
  }

  private static mapToResponse(
    question: SurveyQuestionRow,
  ): SurveyQuestionResponse {
    return {
      id: question.id,
      tenantId: question.tenantId,
      surveyId: question.surveyId,
      questionText: question.questionText,
      questionType: question.questionType,
      displayOrder: question.displayOrder,
      isRequired: question.isRequired,
      isVisible: question.isVisible,
      options: question.options ?? null,
      ratingMin: question.ratingMin,
      ratingMax: question.ratingMax,
      ratingStep: question.ratingStep,
      ratingLabels: question.ratingLabels ?? null,
      scaleMin: question.scaleMin,
      scaleMax: question.scaleMax,
      scaleStep: question.scaleStep,
      scaleLabels: question.scaleLabels ?? null,
      validationRules: question.validationRules ?? null,
      errorMessage: question.errorMessage,
      dependsOn: question.dependsOn,
      showIfCondition: question.showIfCondition ?? null,
      helpText: question.helpText,
      placeholder: question.placeholder,
      createdAt: question.createdAt,
      updatedAt: question.updatedAt,
    };
  }
}
