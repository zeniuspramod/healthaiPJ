/**
 * Survey Template Repository
 * Location: apps/hospital/services/survey-template/survey-template.repository.ts
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.7, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6
 *
 * Data access layer for Survey Template (Survey model).
 * All queries enforce tenant isolation via tenantId filtering.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateSurveyTemplateRequest,
  UpdateSurveyTemplateRequest,
  QuerySurveyTemplateParams,
} from "./survey-template.contract";
import type {
  SurveyTemplateResponse,
  SurveyTemplateListResponse,
} from "./survey-template.responses";

// =============================================================================
// CONSTANTS
// =============================================================================

const DRAFT_STATUS = "draft";
const COUNT_INCLUDE = {
  _count: { select: { questions: true, responses: true } },
} as const;

/** Shape returned by Prisma queries that include _count for questions and responses */
interface SurveyWithCounts {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  title: string;
  description: string | null;
  surveyType: string;
  targetAudience: string | null;
  departmentId: string | null;
  doctorId: string | null;
  status: string;
  isActive: boolean;
  isAnonymous: boolean;
  allowMultipleResponses: boolean;
  requiresAuthentication: boolean;
  showProgress: boolean;
  showQuestionNumbers: boolean;
  startDate: Date | null;
  endDate: Date | null;
  autoTrigger: boolean;
  triggerEvent: string | null;
  triggerDelayHours: number | null;
  estimatedMinutes: number | null;
  completionMessage: string | null;
  redirectUrl: string | null;
  hasIncentive: boolean;
  incentiveType: string | null;
  incentiveValue: number | null;
  incentiveDescription: string | null;
  language: string;
  metadata: unknown;
  version: number;
  createdBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count: { questions: number; responses: number };
}

export class SurveyTemplateRepository {
  /** Create a new survey template with status "draft" */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateSurveyTemplateRequest,
  ): Promise<SurveyTemplateResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const template = await db.survey.create({
      data: {
        tenantId,
        name: data.name,
        code: data.code,
        title: data.title,
        description: data.description ?? null,
        surveyType: data.surveyType,
        targetAudience: data.targetAudience ?? null,
        departmentId: data.departmentId ?? null,
        doctorId: data.doctorId ?? null,
        status: DRAFT_STATUS,
        isActive: false,
        isAnonymous: data.isAnonymous ?? false,
        allowMultipleResponses: data.allowMultipleResponses ?? false,
        requiresAuthentication: data.requiresAuthentication ?? true,
        showProgress: data.showProgress ?? true,
        showQuestionNumbers: data.showQuestionNumbers ?? true,
        startDate: data.startDate ?? null,
        endDate: data.endDate ?? null,
        autoTrigger: data.autoTrigger ?? false,
        triggerEvent: data.triggerEvent ?? null,
        triggerDelayHours: data.triggerDelayHours ?? null,
        estimatedMinutes: data.estimatedMinutes ?? null,
        completionMessage: data.completionMessage ?? null,
        redirectUrl: data.redirectUrl ?? null,
        hasIncentive: data.hasIncentive ?? false,
        incentiveType: data.incentiveType ?? null,
        incentiveValue: data.incentiveValue ?? null,
        incentiveDescription: data.incentiveDescription ?? null,
        language: data.language ?? "en",
        metadata: data.deliveryChannels
          ? { deliveryChannels: data.deliveryChannels }
          : undefined,
        createdBy: userId,
      },
      include: COUNT_INCLUDE,
    });

    return this.mapToResponse(template);
  }

  /** Get survey template by ID with questions ordered by displayOrder */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<SurveyTemplateResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const template = await db.survey.findFirst({
      where: { id, tenantId },
      include: {
        questions: { orderBy: { displayOrder: "asc" } },
        _count: { select: { responses: true } },
      },
    });

    if (!template) return null;

    return this.mapToResponseWithQuestions({
      ...template,
      _count: {
        questions: template.questions.length,
        responses: template._count.responses,
      },
    });
  }

  /** List survey templates with pagination, search, and filters */
  static async list(
    tenantId: string,
    params: QuerySurveyTemplateParams,
  ): Promise<SurveyTemplateListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const where = this.buildWhereClause(tenantId, params);

    const [templates, total] = await Promise.all([
      db.survey.findMany({
        where,
        include: COUNT_INCLUDE,
        orderBy: { [params.sortBy]: params.sortOrder },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      db.survey.count({ where }),
    ]);

    const totalPages = Math.ceil(total / params.pageSize);

    return {
      data: templates.map((t) => this.mapToResponse(t)),
      pagination: {
        page: params.page,
        pageSize: params.pageSize,
        total,
        totalPages,
        hasNext: params.page < totalPages,
        hasPrevious: params.page > 1,
      },
    };
  }

  /** Update survey template (partial update) */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateSurveyTemplateRequest,
  ): Promise<SurveyTemplateResponse> {
    const { db } = await getHospitalTenantContext(tenantId);
    const { deliveryChannels, ...rest } = data;

    const updateData: Record<string, unknown> = { ...rest };
    if (deliveryChannels !== undefined) {
      updateData.metadata = deliveryChannels ? { deliveryChannels } : undefined;
    }

    const template = await db.survey.update({
      where: { id },
      data: updateData,
      include: COUNT_INCLUDE,
    });

    return this.mapToResponse(template);
  }

  /** Delete survey template (hard delete — cascade handles questions) */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);
    await db.survey.delete({ where: { id } });
  }

  /** Check if a code already exists for the tenant */
  static async codeExists(
    tenantId: string,
    code: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);

    const existing = await db.survey.findFirst({
      where: { tenantId, code, ...(excludeId && { id: { not: excludeId } }) },
      select: { id: true },
    });

    return !!existing;
  }

  /** Get the count of SurveyResponses for a template */
  static async getResponseCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.surveyResponse.count({ where: { tenantId, surveyId: id } });
  }

  /** Get the count of SurveyQuestions for a template */
  static async getQuestionCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);
    return db.surveyQuestion.count({ where: { tenantId, surveyId: id } });
  }

  // PRIVATE HELPERS

  private static buildWhereClause(
    tenantId: string,
    params: QuerySurveyTemplateParams,
  ) {
    return {
      tenantId,
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: "insensitive" as const } },
          { code: { contains: params.search, mode: "insensitive" as const } },
          { title: { contains: params.search, mode: "insensitive" as const } },
        ],
      }),
      ...(params.surveyType && { surveyType: params.surveyType }),
      ...(params.status && { status: params.status }),
      ...(params.targetAudience && { targetAudience: params.targetAudience }),
    };
  }

  private static mapToResponse(
    template: SurveyWithCounts,
  ): SurveyTemplateResponse {
    const metadata = template.metadata as Record<string, unknown> | null;
    const deliveryChannels = metadata?.deliveryChannels as string[] | undefined;

    return {
      id: template.id,
      tenantId: template.tenantId,
      name: template.name,
      code: template.code,
      title: template.title,
      description: template.description,
      surveyType: template.surveyType,
      targetAudience: template.targetAudience,
      departmentId: template.departmentId,
      doctorId: template.doctorId,
      status: template.status,
      isActive: template.isActive,
      isAnonymous: template.isAnonymous,
      allowMultipleResponses: template.allowMultipleResponses,
      requiresAuthentication: template.requiresAuthentication,
      showProgress: template.showProgress,
      showQuestionNumbers: template.showQuestionNumbers,
      startDate: template.startDate,
      endDate: template.endDate,
      autoTrigger: template.autoTrigger,
      triggerEvent: template.triggerEvent,
      triggerDelayHours: template.triggerDelayHours,
      estimatedMinutes: template.estimatedMinutes,
      completionMessage: template.completionMessage,
      redirectUrl: template.redirectUrl,
      hasIncentive: template.hasIncentive,
      incentiveType: template.incentiveType,
      incentiveValue: template.incentiveValue,
      incentiveDescription: template.incentiveDescription,
      language: template.language,
      deliveryChannels: deliveryChannels ?? null,
      version: template.version,
      questionCount: template._count.questions,
      responseCount: template._count.responses,
      createdBy: template.createdBy,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }

  private static mapToResponseWithQuestions(
    template: SurveyWithCounts & { questions?: unknown[] },
  ): SurveyTemplateResponse {
    const baseResponse = this.mapToResponse(template);

    if (template.questions) {
      return {
        ...baseResponse,
        questions: template.questions as SurveyTemplateResponse["questions"],
      };
    }

    return baseResponse;
  }
}
