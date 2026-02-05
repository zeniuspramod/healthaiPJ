/**
 * Consent Template Service
 * Location: apps/hospital/services/consent-template/consent-template.service.ts
 * Requirements: 10.1-10.11, 12.1
 *
 * Business logic for Consent Template.
 * Supports DPDP Act 2023 compliance with versioning,
 * multi-language content, and usage tracking.
 */

import { ConsentTemplateRepository } from "./consent-template.repository";
import {
  templateNotFoundError,
  codeVersionExistsError,
  hasConsentsError,
  cannotDeactivateRequiredError,
  invalidDateRangeError,
  versionExistsError,
} from "./consent-template.errors";
import type {
  CreateConsentTemplateRequest,
  UpdateConsentTemplateRequest,
  QueryConsentTemplateParams,
  ConsentTemplateResponse,
  ConsentTemplateListResponse,
} from "./consent-template.contract";
import { AuditLogger, AuditResource } from "@/lib/security";

// =============================================================================
// SERVICE CLASS
// =============================================================================

export class ConsentTemplateService {
  /**
   * Create a new consent template
   * Requirements: 10.1, 10.7
   */
  static async create(
    tenantId: string,
    userId: string,
    data: CreateConsentTemplateRequest,
  ): Promise<ConsentTemplateResponse> {
    // Check for duplicate code+version
    const exists = await ConsentTemplateRepository.codeVersionExists(
      tenantId,
      data.code,
      data.version,
    );
    if (exists) {
      throw codeVersionExistsError(data.code, data.version);
    }

    // Validate date range
    if (data.effectiveFrom && data.effectiveTo) {
      if (data.effectiveTo <= data.effectiveFrom) {
        throw invalidDateRangeError();
      }
    }

    const template = await ConsentTemplateRepository.create(
      tenantId,
      userId,
      data,
    );

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.CONSENT_TEMPLATE,
      resourceId: template.id,
      operation: "create",
      endpoint: "/api/v1/consent-template",
      ipAddress: "server",
      details: {
        code: data.code,
        version: data.version,
        consentType: data.consentType,
      },
    });

    return template;
  }

  /**
   * Get consent template by ID
   */
  static async getById(
    tenantId: string,
    id: string,
  ): Promise<ConsentTemplateResponse> {
    const template = await ConsentTemplateRepository.getById(tenantId, id);
    if (!template) {
      throw templateNotFoundError(id);
    }
    return template;
  }

  /**
   * List consent templates with pagination
   * Requirements: 10.1
   */
  static async list(
    tenantId: string,
    params: QueryConsentTemplateParams,
  ): Promise<ConsentTemplateListResponse> {
    return ConsentTemplateRepository.list(tenantId, params);
  }

  /**
   * Update consent template
   * Requirements: 10.1, 10.7
   */
  static async update(
    tenantId: string,
    userId: string,
    id: string,
    data: UpdateConsentTemplateRequest,
  ): Promise<ConsentTemplateResponse> {
    // Verify template exists
    const existing = await ConsentTemplateRepository.getById(tenantId, id);
    if (!existing) {
      throw templateNotFoundError(id);
    }

    // Validate date range if both provided
    const effectiveFrom = data.effectiveFrom ?? existing.effectiveFrom;
    const effectiveTo = data.effectiveTo ?? existing.effectiveTo;
    if (effectiveFrom && effectiveTo) {
      if (effectiveTo <= effectiveFrom) {
        throw invalidDateRangeError();
      }
    }

    // Check if trying to deactivate a required template with active consents
    if (
      data.isActive === false &&
      existing.isRequired &&
      existing.usageCount > 0
    ) {
      throw cannotDeactivateRequiredError(existing.code);
    }

    const template = await ConsentTemplateRepository.update(tenantId, id, data);

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.CONSENT_TEMPLATE,
      resourceId: id,
      operation: "update",
      endpoint: "/api/v1/consent-template",
      ipAddress: "server",
      details: { changes: Object.keys(data) },
    });

    return template;
  }

  /**
   * Delete consent template
   * Requirements: 10.1
   */
  static async delete(
    tenantId: string,
    userId: string,
    id: string,
  ): Promise<void> {
    // Verify template exists
    const existing = await ConsentTemplateRepository.getById(tenantId, id);
    if (!existing) {
      throw templateNotFoundError(id);
    }

    // Check for patient consents
    const consentCount = await ConsentTemplateRepository.getConsentCount(
      tenantId,
      id,
    );
    if (consentCount > 0) {
      throw hasConsentsError(id, consentCount);
    }

    await ConsentTemplateRepository.delete(tenantId, id);

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.CONSENT_TEMPLATE,
      resourceId: id,
      operation: "delete",
      endpoint: "/api/v1/consent-template",
      ipAddress: "server",
      details: { code: existing.code, version: existing.version },
    });
  }

  /**
   * Create a new version of an existing template
   * Requirements: 10.7
   */
  static async createNewVersion(
    tenantId: string,
    userId: string,
    id: string,
    newVersion: string,
  ): Promise<ConsentTemplateResponse> {
    // Get existing template
    const existing = await ConsentTemplateRepository.getById(tenantId, id);
    if (!existing) {
      throw templateNotFoundError(id);
    }

    // Check if version already exists
    const versionExists = await ConsentTemplateRepository.codeVersionExists(
      tenantId,
      existing.code,
      newVersion,
    );
    if (versionExists) {
      throw versionExistsError(existing.code, newVersion);
    }

    // Create new version with same data
    const newTemplate = await ConsentTemplateRepository.create(
      tenantId,
      userId,
      {
        code: existing.code,
        name: existing.name,
        version: newVersion,
        consentType:
          existing.consentType as CreateConsentTemplateRequest["consentType"],
        category: existing.category,
        triggerEvent:
          existing.triggerEvent as CreateConsentTemplateRequest["triggerEvent"],
        isRequired: existing.isRequired,
        departments: existing.departments,
        defaultDurationDays: existing.defaultDurationDays,
        isRenewable: existing.isRenewable,
        allowedSignatories:
          existing.allowedSignatories as CreateConsentTemplateRequest["allowedSignatories"],
        witnessRequired: existing.witnessRequired,
        signatureMethods:
          existing.signatureMethods as CreateConsentTemplateRequest["signatureMethods"],
        dataScope:
          existing.dataScope as CreateConsentTemplateRequest["dataScope"],
        content: existing.content,
        effectiveFrom: new Date(),
        effectiveTo: null,
      },
    );

    // Audit log
    await AuditLogger.logPhiWrite({
      tenantId,
      userId,
      resource: AuditResource.CONSENT_TEMPLATE,
      resourceId: newTemplate.id,
      operation: "create",
      endpoint: "/api/v1/consent-template",
      ipAddress: "server",
      details: {
        code: existing.code,
        previousVersion: existing.version,
        newVersion,
        action: "version_created",
      },
    });

    return newTemplate;
  }

  /**
   * Get all versions of a template
   * Requirements: 10.7
   */
  static async getVersions(tenantId: string, code: string): Promise<string[]> {
    return ConsentTemplateRepository.getVersionsByCode(tenantId, code);
  }

  /**
   * Get active templates by trigger event
   * Requirements: 10.5
   */
  static async getByTriggerEvent(
    tenantId: string,
    triggerEvent: string,
  ): Promise<ConsentTemplateResponse[]> {
    return ConsentTemplateRepository.getByTriggerEvent(tenantId, triggerEvent);
  }

  /**
   * Get required templates for a trigger event
   * Requirements: 10.5
   */
  static async getRequiredTemplates(
    tenantId: string,
    triggerEvent: string,
  ): Promise<ConsentTemplateResponse[]> {
    const templates = await ConsentTemplateRepository.getByTriggerEvent(
      tenantId,
      triggerEvent,
    );
    return templates.filter((t) => t.isRequired);
  }
}
