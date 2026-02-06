/**
 * Hospital Portal - Audit Logger Service
 *
 * PURPOSE: Comprehensive audit logging for PHI/PII access
 * Compliant with DISHA, DPDP Act 2023, and healthcare regulations
 *
 * PRINCIPLES:
 * - Every PHI/PII access MUST be logged
 * - Logs must be immutable and tamper-evident
 * - No sensitive data in log messages (use masked values)
 * - Structured logging for analysis
 *
 * Requirements: 12.1, 12.2, 12.3
 */

import { getHospitalTenantContext, HospitalTypes } from "@healthai/database";

// ============================================================================
// SECTION 1: AUDIT EVENT TYPES
// ============================================================================

/**
 * Audit action categories per DISHA requirements
 * Maps to AuditLog.action field in Prisma schema
 */
export enum AuditAction {
  // Data Access Events
  PHI_READ = "PHI_READ",
  PHI_CREATE = "PHI_CREATE",
  PHI_UPDATE = "PHI_UPDATE",
  PHI_DELETE = "PHI_DELETE",
  PHI_EXPORT = "PHI_EXPORT",
  PHI_PRINT = "PHI_PRINT",

  // PII Events
  PII_READ = "PII_READ",
  PII_CREATE = "PII_CREATE",
  PII_UPDATE = "PII_UPDATE",
  PII_CONSENT = "PII_CONSENT",

  // Authentication Events
  AUTH_LOGIN = "AUTH_LOGIN",
  AUTH_LOGOUT = "AUTH_LOGOUT",
  AUTH_FAILED = "AUTH_FAILED",
  AUTH_MFA = "AUTH_MFA",

  // Authorization Events
  AUTHZ_GRANTED = "AUTHZ_GRANTED",
  AUTHZ_DENIED = "AUTHZ_DENIED",

  // System Events
  CONFIG_CHANGE = "CONFIG_CHANGE",
  SECURITY_ALERT = "SECURITY_ALERT",
}

/**
 * Resource types for audit logging
 * Maps to AuditLog.resource field in Prisma schema
 */
export enum AuditResource {
  PATIENT = "patient",
  APPOINTMENT = "appointment",
  CONSULTATION = "consultation",
  PRESCRIPTION = "prescription",
  LAB_ORDER = "lab_order",
  LAB_RESULT = "lab_result",
  ADMISSION = "admission",
  DISCHARGE = "discharge",
  INVOICE = "invoice",
  PAYMENT = "payment",
  USER = "user",
  ROLE = "role",
  PERMISSION = "permission",
  CONSENT = "consent",
  DOCUMENT = "document",
  SECURITY = "security",
  CONFIG = "config",
  DEPARTMENT = "department",
  STAFF = "staff",
  STAFF_MEMBER = "staff_member",
  SHIFT = "shift",
  ATTENDANCE = "attendance",
  LEAVE = "leave",
  USER_PREFERENCES = "user_preferences",
  HOSPITAL_CONFIG = "hospital_config",
  SERVICE_CATEGORY = "service_category",
  RATE_LIST = "rate_list",
  CONSENT_TEMPLATE = "consent_template",
  SURVEY_TEMPLATE = "survey_template",
}

// ============================================================================
// SECTION 2: DATA MASKING UTILITIES
// ============================================================================

/**
 * Mask sensitive data for logging
 * NEVER log raw PII/PHI values
 */
export const DataMasker = {
  aadhaar(value: string): string {
    if (!value || value.length !== 12) return "[INVALID_AADHAAR]";
    return `XXXX-XXXX-${value.slice(-4)}`;
  },

  phone(value: string): string {
    if (!value || value.length < 4) return "[INVALID_PHONE]";
    return `XXXXXX${value.slice(-4)}`;
  },

  email(value: string): string {
    if (!value || !value.includes("@")) return "[INVALID_EMAIL]";
    const [local, domain] = value.split("@");
    return `${local[0]}***@${domain}`;
  },

  abha(value: string): string {
    if (!value || value.length !== 14) return "[INVALID_ABHA]";
    return `XX-XXXX-XXXX-${value.slice(-4)}`;
  },

  name(value: string): string {
    if (!value) return "[REDACTED]";
    return value
      .split(" ")
      .map((part) => (part.length > 0 ? `${part[0]}***` : ""))
      .join(" ");
  },

  id(value: string): string {
    if (!value || value.length < 8) return value || "[INVALID_ID]";
    return `${value.slice(0, 4)}...${value.slice(-4)}`;
  },

  object(obj: Record<string, unknown>): Record<string, unknown> {
    const sensitiveFields = [
      "aadhaar",
      "abha",
      "abhaNumber",
      "phone",
      "mobile",
      "email",
      "name",
      "firstName",
      "lastName",
      "address",
      "pan",
      "passport",
      "drivingLicense",
      "password",
      "token",
    ];

    const masked: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(obj)) {
      if (sensitiveFields.some((f) => key.toLowerCase().includes(f))) {
        masked[key] = "[REDACTED]";
      } else if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
      ) {
        masked[key] = this.object(value as Record<string, unknown>);
      } else {
        masked[key] = value;
      }
    }

    return masked;
  },
};

// ============================================================================
// SECTION 3: AUDIT LOGGER TYPES
// ============================================================================

interface BaseAuditParams {
  tenantId: string;
  userId?: string;
  resource: AuditResource | string;
  resourceId?: string;
  endpoint?: string;
  method?: string;
  ipAddress?: string;
  userAgent?: string;
  statusCode?: number;
  reason?: string;
  description?: string;
}

interface PhiReadParams extends BaseAuditParams {
  actorRole?: string;
  fieldsAccessed?: string[];
}

interface PhiWriteParams extends BaseAuditParams {
  actorRole?: string;
  operation: "create" | "update" | "delete";
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  changedFields?: string[];
}

interface AuthzDeniedParams extends BaseAuditParams {
  actorRole?: string;
  requiredPermission: string;
}

interface SecurityAlertParams {
  tenantId: string;
  userId?: string;
  alertType: string;
  description: string;
  ipAddress?: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// SECTION 4: AUDIT LOGGER CLASS
// ============================================================================

export class AuditLogger {
  static async logPhiRead(params: PhiReadParams): Promise<void> {
    await this.log({
      action: AuditAction.PHI_READ,
      tenantId: params.tenantId,
      userId: params.userId,
      resource: params.resource,
      resourceId: params.resourceId,
      endpoint: params.endpoint,
      method: params.method || "GET",
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      statusCode: params.statusCode || 200,
      reason: params.reason,
      description: params.description || `Read ${params.resource}`,
      newValues: params.fieldsAccessed
        ? { fieldsAccessed: params.fieldsAccessed }
        : undefined,
    });
  }

  static async logPhiWrite(params: PhiWriteParams): Promise<void> {
    const actionMap = {
      create: AuditAction.PHI_CREATE,
      update: AuditAction.PHI_UPDATE,
      delete: AuditAction.PHI_DELETE,
    };

    await this.log({
      action: actionMap[params.operation],
      tenantId: params.tenantId,
      userId: params.userId,
      resource: params.resource,
      resourceId: params.resourceId,
      endpoint: params.endpoint,
      method:
        params.operation === "create"
          ? "POST"
          : params.operation === "update"
            ? "PUT"
            : "DELETE",
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      statusCode:
        params.statusCode || (params.operation === "create" ? 201 : 200),
      reason: params.reason,
      description:
        params.description || `${params.operation} ${params.resource}`,
      oldValues: params.oldValues
        ? DataMasker.object(params.oldValues)
        : undefined,
      newValues: params.newValues
        ? DataMasker.object(params.newValues)
        : undefined,
    });
  }

  static async logAuthzDenied(params: AuthzDeniedParams): Promise<void> {
    await this.log({
      action: AuditAction.AUTHZ_DENIED,
      tenantId: params.tenantId,
      userId: params.userId,
      resource: params.resource,
      resourceId: params.resourceId,
      endpoint: params.endpoint,
      method: params.method,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      statusCode: 403,
      reason: `Missing permission: ${params.requiredPermission}`,
      description: params.description || `Access denied to ${params.resource}`,
    });
  }

  static async logSecurityAlert(params: SecurityAlertParams): Promise<void> {
    await this.log({
      action: AuditAction.SECURITY_ALERT,
      tenantId: params.tenantId,
      userId: params.userId,
      resource: AuditResource.SECURITY,
      resourceId: undefined,
      ipAddress: params.ipAddress,
      reason: params.alertType,
      description: params.description,
      newValues: params.metadata
        ? DataMasker.object(params.metadata)
        : undefined,
    });
  }

  static async logAuth(params: {
    tenantId: string;
    userId?: string;
    action: "login" | "logout" | "failed" | "mfa";
    ipAddress?: string;
    userAgent?: string;
    reason?: string;
    description?: string;
  }): Promise<void> {
    const actionMap = {
      login: AuditAction.AUTH_LOGIN,
      logout: AuditAction.AUTH_LOGOUT,
      failed: AuditAction.AUTH_FAILED,
      mfa: AuditAction.AUTH_MFA,
    };

    await this.log({
      action: actionMap[params.action],
      tenantId: params.tenantId,
      userId: params.userId,
      resource: AuditResource.USER,
      resourceId: params.userId,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      statusCode: params.action === "failed" ? 401 : 200,
      reason: params.reason,
      description: params.description || `Authentication ${params.action}`,
    });
  }

  static async logConfigChange(params: {
    tenantId: string;
    userId: string;
    resource: AuditResource | string;
    resourceId?: string;
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
    description?: string;
  }): Promise<void> {
    await this.log({
      action: AuditAction.CONFIG_CHANGE,
      tenantId: params.tenantId,
      userId: params.userId,
      resource: params.resource,
      resourceId: params.resourceId,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      statusCode: 200,
      description:
        params.description || `Configuration change on ${params.resource}`,
      oldValues: params.oldValues
        ? DataMasker.object(params.oldValues)
        : undefined,
      newValues: params.newValues
        ? DataMasker.object(params.newValues)
        : undefined,
    });
  }

  private static async log(params: {
    action: AuditAction;
    tenantId: string;
    userId?: string;
    resource: AuditResource | string;
    resourceId?: string;
    endpoint?: string;
    method?: string;
    ipAddress?: string;
    userAgent?: string;
    statusCode?: number;
    reason?: string;
    description?: string;
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
  }): Promise<void> {
    try {
      const { db } = await getHospitalTenantContext(params.tenantId);

      await db.auditLog.create({
        data: {
          tenantId: params.tenantId,
          userId: params.userId || null,
          action: params.action,
          resource: params.resource,
          resourceId: params.resourceId || null,
          oldValues: params.oldValues as
            | HospitalTypes.Prisma.InputJsonValue
            | undefined,
          newValues: params.newValues as
            | HospitalTypes.Prisma.InputJsonValue
            | undefined,
          ipAddress: params.ipAddress || null,
          userAgent: params.userAgent || null,
          endpoint: params.endpoint || null,
          method: params.method || null,
          statusCode: params.statusCode || null,
          reason: params.reason || null,
          description: params.description || null,
        },
      });

      if (process.env.NODE_ENV === "development") {
        console.log("[AUDIT]", {
          action: params.action,
          resource: params.resource,
          resourceId: params.resourceId
            ? DataMasker.id(params.resourceId)
            : null,
          userId: params.userId ? DataMasker.id(params.userId) : null,
          timestamp: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("[AUDIT_ERROR] Failed to write audit log:", error);
    }
  }
}

// ============================================================================
// SECTION 5: AUDIT MIDDLEWARE FOR API ROUTES
// ============================================================================

export function extractIpAddress(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function extractUserAgent(req: Request): string {
  return req.headers.get("user-agent") || "unknown";
}

interface AuditSession {
  userId: string;
  role?: string;
  tenantId: string;
}

export function withAuditLogging(
  resourceType: AuditResource | string,
  options: {
    logReads?: boolean;
    logWrites?: boolean;
    sensitiveFields?: string[];
  } = {},
) {
  const { logReads = true, logWrites = true } = options;

  return async function auditMiddleware(
    req: Request,
    session: AuditSession,
    resourceId: string,
    operation: "read" | "create" | "update" | "delete",
    additionalData?: {
      oldValues?: Record<string, unknown>;
      newValues?: Record<string, unknown>;
      changedFields?: string[];
      reason?: string;
    },
  ): Promise<void> {
    const ipAddress = extractIpAddress(req);
    const userAgent = extractUserAgent(req);
    const endpoint = new URL(req.url).pathname;

    if (operation === "read" && logReads) {
      await AuditLogger.logPhiRead({
        tenantId: session.tenantId,
        userId: session.userId,
        actorRole: session.role,
        resource: resourceType,
        resourceId,
        endpoint,
        method: "GET",
        ipAddress,
        userAgent,
        reason: additionalData?.reason,
      });
    }

    if (["create", "update", "delete"].includes(operation) && logWrites) {
      await AuditLogger.logPhiWrite({
        tenantId: session.tenantId,
        userId: session.userId,
        actorRole: session.role,
        resource: resourceType,
        resourceId,
        operation: operation as "create" | "update" | "delete",
        endpoint,
        ipAddress,
        userAgent,
        oldValues: additionalData?.oldValues,
        newValues: additionalData?.newValues,
        changedFields: additionalData?.changedFields,
        reason: additionalData?.reason,
      });
    }
  };
}
