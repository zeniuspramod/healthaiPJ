/**
 * Consent Template Repository
 * Location: apps/hospital/services/consent-template/consent-template.repository.ts
 * Requirements: 10.1-10.11
 *
 * Data access layer for Consent Template.
 * All queries enforce tenant isolation.
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  CreateConsentTemplateRequest,
  UpdateConsentTemplateRequest,
  QueryConsentTemplateParams,
  ConsentTemplateResponse,
  ConsentTemplateListResponse,
} from "./consent-template.contract";

// =============================================================================
// REPOSITORY CLASS
// =============================================================================

export class ConsentTemplateRepository {
  /**
   * Create a new consent template
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateConsentTemplateRequest,
  ): Promise<ConsentTemplateResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const template = await db.consentFormTemplate.create({
      data: {
        tenantId,
        code: data.code,
        name: data.name,
        version: data.version,
        consentType: data.consentType,
        category: data.category,
        triggerEvent: data.triggerEvent,
        isRequired: data.isRequired,
        departments: data.departments,
        defaultDurationDays: data.defaultDurationDays,
        isRenewable: data.isRenewable,
        allowedSignatories: data.allowedSignatories,
        witnessRequired: data.witnessRequired,
        signatureMethods: data.signatureMethods,
        dataScope: data.dataScope,
        content: data.content,
        effectiveFrom: data.effectiveFrom || new Date(),
        effectiveTo: data.effectiveTo,
        createdBy: userId,
      },
      include: {
        _count: { select: { consents: true } },
      },
    });

    return this.mapToResponse(template);
  }

  /**
   * Get consent template by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<ConsentTemplateResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const template = await db.consentFormTemplate.findFirst({
      where: { id, tenantId },
      include: {
        _count: { select: { consents: true } },
      },
    });

    if (!template) return null;

    return this.mapToResponse(template);
  }

  /**
   * Get consent template by code and version
   */
  static async getByCodeVersion(
    tenantId: string,
    code: string,
    version: string,
  ): Promise<ConsentTemplateResponse | null> {
    const { db } = await getHospitalTenantContext(tenantId);

    const template = await db.consentFormTemplate.findFirst({
      where: { tenantId, code, version },
      include: {
        _count: { select: { consents: true } },
      },
    });

    if (!template) return null;

    return this.mapToResponse(template);
  }

  /**
   * List consent templates with pagination and filtering
   */
  static async list(
    tenantId: string,
    params: QueryConsentTemplateParams,
  ): Promise<ConsentTemplateListResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    const where = {
      tenantId,
      ...(params.search && {
        OR: [
          { name: { contains: params.search, mode: "insensitive" as const } },
          { code: { contains: params.search, mode: "insensitive" as const } },
        ],
      }),
      ...(params.consentType && { consentType: params.consentType }),
      ...(params.triggerEvent && { triggerEvent: params.triggerEvent }),
      ...(params.isActive !== undefined && { isActive: params.isActive }),
      ...(params.isRequired !== undefined && { isRequired: params.isRequired }),
    };

    const [templates, total] = await Promise.all([
      db.consentFormTemplate.findMany({
        where,
        include: {
          _count: { select: { consents: true } },
        },
        orderBy: { [params.sortBy]: params.sortOrder },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      db.consentFormTemplate.count({ where }),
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

  /**
   * Update consent template
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateConsentTemplateRequest,
  ): Promise<ConsentTemplateResponse> {
    const { db } = await getHospitalTenantContext(tenantId);

    // Remove null values for effectiveFrom since Prisma doesn't accept null for required DateTime
    const updateData: Record<string, unknown> = { ...data };
    if (updateData.effectiveFrom === null) {
      delete updateData.effectiveFrom;
    }

    const template = await db.consentFormTemplate.update({
      where: { id },
      data: updateData,
      include: {
        _count: { select: { consents: true } },
      },
    });

    return this.mapToResponse(template);
  }

  /**
   * Delete consent template
   */
  static async delete(tenantId: string, id: string): Promise<void> {
    const { db } = await getHospitalTenantContext(tenantId);

    await db.consentFormTemplate.delete({
      where: { id },
    });
  }

  /**
   * Check if code+version exists
   */
  static async codeVersionExists(
    tenantId: string,
    code: string,
    version: string,
    excludeId?: string,
  ): Promise<boolean> {
    const { db } = await getHospitalTenantContext(tenantId);

    const existing = await db.consentFormTemplate.findFirst({
      where: {
        tenantId,
        code,
        version,
        ...(excludeId && { id: { not: excludeId } }),
      },
      select: { id: true },
    });

    return !!existing;
  }

  /**
   * Get consent count for a template
   */
  static async getConsentCount(tenantId: string, id: string): Promise<number> {
    const { db } = await getHospitalTenantContext(tenantId);

    return db.patientConsent.count({
      where: { tenantId, templateId: id },
    });
  }

  /**
   * Get all versions of a template by code
   */
  static async getVersionsByCode(
    tenantId: string,
    code: string,
  ): Promise<string[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const templates = await db.consentFormTemplate.findMany({
      where: { tenantId, code },
      select: { version: true },
      orderBy: { version: "desc" },
    });

    return templates.map((t) => t.version);
  }

  /**
   * Get active templates by trigger event
   */
  static async getByTriggerEvent(
    tenantId: string,
    triggerEvent: string,
  ): Promise<ConsentTemplateResponse[]> {
    const { db } = await getHospitalTenantContext(tenantId);

    const templates = await db.consentFormTemplate.findMany({
      where: {
        tenantId,
        triggerEvent,
        isActive: true,
        effectiveFrom: { lte: new Date() },
        OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date() } }],
      },
      include: {
        _count: { select: { consents: true } },
      },
      orderBy: { name: "asc" },
    });

    return templates.map((t) => this.mapToResponse(t));
  }

  // ===========================================================================
  // PRIVATE HELPERS
  // ===========================================================================

  private static mapToResponse(template: {
    id: string;
    tenantId: string;
    code: string;
    name: string;
    version: string;
    consentType: string;
    category: string | null;
    triggerEvent: string;
    isRequired: boolean;
    departments: string[];
    defaultDurationDays: number | null;
    isRenewable: boolean;
    allowedSignatories: string[];
    witnessRequired: boolean;
    signatureMethods: string[];
    dataScope: string[];
    content: unknown;
    isActive: boolean;
    effectiveFrom: Date;
    effectiveTo: Date | null;
    createdBy: string;
    createdAt: Date;
    updatedAt: Date;
    _count: { consents: number };
  }): ConsentTemplateResponse {
    return {
      id: template.id,
      tenantId: template.tenantId,
      code: template.code,
      name: template.name,
      version: template.version,
      consentType: template.consentType,
      category: template.category,
      triggerEvent: template.triggerEvent,
      isRequired: template.isRequired,
      departments: template.departments,
      defaultDurationDays: template.defaultDurationDays,
      isRenewable: template.isRenewable,
      allowedSignatories: template.allowedSignatories,
      witnessRequired: template.witnessRequired,
      signatureMethods: template.signatureMethods,
      dataScope: template.dataScope,
      content: template.content as Record<
        string,
        { title: string; body: string }
      >,
      isActive: template.isActive,
      effectiveFrom: template.effectiveFrom,
      effectiveTo: template.effectiveTo,
      usageCount: template._count.consents,
      createdBy: template.createdBy,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt,
    };
  }
}
