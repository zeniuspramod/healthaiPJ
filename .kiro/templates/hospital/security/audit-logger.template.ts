/**
 * Hospital Portal - Audit Logger Template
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
 * FILE NAMING: audit-logger.ts
 * LOCATION: packages/services/src/hospital/infrastructure/audit-logger.ts
 */

import { getHospitalTenantContext } from '@healthai/database'

// ============================================================================
// SECTION 1: AUDIT EVENT TYPES
// ============================================================================

/**
 * Audit event categories per DISHA requirements
 */
export enum AuditCategory {
  // Data Access Events
  PHI_READ = 'PHI_READ',           // Reading patient health information
  PHI_WRITE = 'PHI_WRITE',         // Creating/updating PHI
  PHI_DELETE = 'PHI_DELETE',       // Deleting PHI
  PHI_EXPORT = 'PHI_EXPORT',       // Exporting/downloading PHI
  PHI_PRINT = 'PHI_PRINT',         // Printing PHI

  // PII Events
  PII_READ = 'PII_READ',           // Reading personal identifiable info
  PII_WRITE = 'PII_WRITE',         // Creating/updating PII
  PII_CONSENT = 'PII_CONSENT',     // Consent capture/withdrawal

  // Authentication Events
  AUTH_LOGIN = 'AUTH_LOGIN',
  AUTH_LOGOUT = 'AUTH_LOGOUT',
  AUTH_FAILED = 'AUTH_FAILED',
  AUTH_MFA = 'AUTH_MFA',

  // Authorization Events
  AUTHZ_GRANTED = 'AUTHZ_GRANTED',
  AUTHZ_DENIED = 'AUTHZ_DENIED',

  // System Events
  CONFIG_CHANGE = 'CONFIG_CHANGE',
  SECURITY_ALERT = 'SECURITY_ALERT',
}

/**
 * Audit event severity levels
 */
export enum AuditSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  CRITICAL = 'CRITICAL',
}

/**
 * Audit log entry structure
 */
export interface AuditLogEntry {
  // Event identification
  id: string
  timestamp: Date
  category: AuditCategory
  severity: AuditSeverity
  action: string

  // Actor information (WHO)
  actorId: string
  actorType: 'user' | 'system' | 'api'
  actorRole?: string
  actorIp?: string
  actorUserAgent?: string

  // Resource information (WHAT)
  resourceType: string
  resourceId: string
  resourceTenantId: string

  // Context (WHERE/HOW)
  endpoint?: string
  method?: string
  sessionId?: string

  // Outcome
  outcome: 'success' | 'failure' | 'partial'
  outcomeReason?: string

  // Additional context (NO PII/PHI here)
  metadata?: Record<string, unknown>

  // Integrity
  checksum?: string
}

// ============================================================================
// SECTION 2: DATA MASKING UTILITIES
// ============================================================================

/**
 * Mask sensitive data for logging
 * NEVER log raw PII/PHI values
 */
export const DataMasker = {
  /**
   * Mask Aadhaar number: 123456789012 → XXXX-XXXX-9012
   */
  aadhaar(value: string): string {
    if (!value || value.length !== 12) return '[INVALID_AADHAAR]'
    return `XXXX-XXXX-${value.slice(-4)}`
  },

  /**
   * Mask phone number: 9876543210 → XXXXXX3210
   */
  phone(value: string): string {
    if (!value || value.length < 4) return '[INVALID_PHONE]'
    return `XXXXXX${value.slice(-4)}`
  },

  /**
   * Mask email: user@example.com → u***@example.com
   */
  email(value: string): string {
    if (!value || !value.includes('@')) return '[INVALID_EMAIL]'
    const [local, domain] = value.split('@')
    return `${local[0]}***@${domain}`
  },

  /**
   * Mask ABHA number: 12345678901234 → XX-XXXX-XXXX-1234
   */
  abha(value: string): string {
    if (!value || value.length !== 14) return '[INVALID_ABHA]'
    return `XX-XXXX-XXXX-${value.slice(-4)}`
  },

  /**
   * Mask patient name: John Doe → J*** D***
   */
  name(value: string): string {
    if (!value) return '[REDACTED]'
    return value
      .split(' ')
      .map((part) => (part.length > 0 ? `${part[0]}***` : ''))
      .join(' ')
  },

  /**
   * Mask any ID for logging
   */
  id(value: string): string {
    if (!value || value.length < 8) return '[INVALID_ID]'
    return `${value.slice(0, 4)}...${value.slice(-4)}`
  },

  /**
   * Auto-detect and mask sensitive fields in an object
   */
  object(obj: Record<string, unknown>): Record<string, unknown> {
    const sensitiveFields = [
      'aadhaar', 'abha', 'abhaNumber', 'phone', 'mobile',
      'email', 'name', 'firstName', 'lastName', 'address',
      'pan', 'passport', 'drivingLicense',
    ]

    const masked: Record<string, unknown> = {}

    for (const [key, value] of Object.entries(obj)) {
      if (sensitiveFields.some((f) => key.toLowerCase().includes(f))) {
        masked[key] = '[REDACTED]'
      } else if (typeof value === 'object' && value !== null) {
        masked[key] = this.object(value as Record<string, unknown>)
      } else {
        masked[key] = value
      }
    }

    return masked
  },
}

// ============================================================================
// SECTION 3: AUDIT LOGGER CLASS
// ============================================================================

/**
 * AuditLogger
 *
 * Centralized audit logging for healthcare compliance
 * All PHI/PII access MUST go through this logger
 */
export class AuditLogger {
  /**
   * Log a PHI read event
   */
  static async logPhiRead(params: {
    tenantId: string
    actorId: string
    actorRole: string
    resourceType: string
    resourceId: string
    endpoint?: string
    ip?: string
    userAgent?: string
    sessionId?: string
    fieldsAccessed?: string[]
  }): Promise<void> {
    await this.log({
      category: AuditCategory.PHI_READ,
      severity: AuditSeverity.INFO,
      action: `Read ${params.resourceType}`,
      outcome: 'success',
      ...params,
      metadata: {
        fieldsAccessed: params.fieldsAccessed,
      },
    })
  }

  /**
   * Log a PHI write event
   */
  static async logPhiWrite(params: {
    tenantId: string
    actorId: string
    actorRole: string
    resourceType: string
    resourceId: string
    operation: 'create' | 'update' | 'delete'
    changedFields?: string[]
    endpoint?: string
    ip?: string
    sessionId?: string
  }): Promise<void> {
    const category =
      params.operation === 'delete'
        ? AuditCategory.PHI_DELETE
        : AuditCategory.PHI_WRITE

    await this.log({
      category,
      severity: AuditSeverity.INFO,
      action: `${params.operation} ${params.resourceType}`,
      outcome: 'success',
      ...params,
      metadata: {
        operation: params.operation,
        changedFields: params.changedFields,
      },
    })
  }

  /**
   * Log an authorization denial
   */
  static async logAuthzDenied(params: {
    tenantId: string
    actorId: string
    actorRole: string
    resourceType: string
    resourceId: string
    requiredPermission: string
    endpoint?: string
    ip?: string
  }): Promise<void> {
    await this.log({
      category: AuditCategory.AUTHZ_DENIED,
      severity: AuditSeverity.WARNING,
      action: `Access denied to ${params.resourceType}`,
      outcome: 'failure',
      outcomeReason: `Missing permission: ${params.requiredPermission}`,
      ...params,
    })
  }

  /**
   * Log a security alert
   */
  static async logSecurityAlert(params: {
    tenantId: string
    actorId?: string
    alertType: string
    description: string
    ip?: string
    metadata?: Record<string, unknown>
  }): Promise<void> {
    await this.log({
      category: AuditCategory.SECURITY_ALERT,
      severity: AuditSeverity.CRITICAL,
      action: params.alertType,
      outcome: 'failure',
      outcomeReason: params.description,
      actorId: params.actorId || 'unknown',
      resourceType: 'security',
      resourceId: 'alert',
      tenantId: params.tenantId,
      ip: params.ip,
      metadata: params.metadata,
    })
  }

  /**
   * Core logging method
   */
  private static async log(params: {
    category: AuditCategory
    severity: AuditSeverity
    action: string
    outcome: 'success' | 'failure' | 'partial'
    outcomeReason?: string
    tenantId: string
    actorId: string
    actorRole?: string
    resourceType: string
    resourceId: string
    endpoint?: string
    ip?: string
    userAgent?: string
    sessionId?: string
    metadata?: Record<string, unknown>
  }): Promise<void> {
    const { db } = await getHospitalTenantContext(params.tenantId)

    const entry: AuditLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      category: params.category,
      severity: params.severity,
      action: params.action,
      actorId: params.actorId,
      actorType: 'user',
      actorRole: params.actorRole,
      actorIp: params.ip,
      actorUserAgent: params.userAgent,
      resourceType: params.resourceType,
      resourceId: DataMasker.id(params.resourceId), // Mask ID in logs
      resourceTenantId: params.tenantId,
      endpoint: params.endpoint,
      sessionId: params.sessionId,
      outcome: params.outcome,
      outcomeReason: params.outcomeReason,
      metadata: params.metadata,
    }

    // Generate checksum for tamper detection
    entry.checksum = await this.generateChecksum(entry)

    // Store in audit log table
    // await db.auditLog.create({ data: entry })

    // Also send to external SIEM if configured
    // await this.sendToSiem(entry)

    // Console log for development (structured)
    if (process.env.NODE_ENV === 'development') {
      console.log('[AUDIT]', JSON.stringify(entry, null, 2))
    }
  }

  /**
   * Generate checksum for tamper detection
   */
  private static async generateChecksum(entry: Omit<AuditLogEntry, 'checksum'>): Promise<string> {
    const data = JSON.stringify(entry)
    const encoder = new TextEncoder()
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(data))
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  }
}

// ============================================================================
// SECTION 4: AUDIT MIDDLEWARE FOR API ROUTES
// ============================================================================

/**
 * Create audit middleware for API routes
 * Automatically logs PHI access
 */
export function withAuditLogging(
  resourceType: string,
  options: {
    logReads?: boolean
    logWrites?: boolean
    sensitiveFields?: string[]
  } = {}
) {
  const { logReads = true, logWrites = true } = options

  return async function auditMiddleware(
    req: Request,
    session: { userId: string; role: string; tenantId: string },
    resourceId: string,
    operation: 'read' | 'create' | 'update' | 'delete'
  ) {
    const ip = req.headers.get('x-forwarded-for') || 'unknown'
    const userAgent = req.headers.get('user-agent') || 'unknown'

    if (operation === 'read' && logReads) {
      await AuditLogger.logPhiRead({
        tenantId: session.tenantId,
        actorId: session.userId,
        actorRole: session.role,
        resourceType,
        resourceId,
        endpoint: req.url,
        ip,
        userAgent,
      })
    }

    if (['create', 'update', 'delete'].includes(operation) && logWrites) {
      await AuditLogger.logPhiWrite({
        tenantId: session.tenantId,
        actorId: session.userId,
        actorRole: session.role,
        resourceType,
        resourceId,
        operation: operation as 'create' | 'update' | 'delete',
        endpoint: req.url,
        ip,
      })
    }
  }
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Import AuditLogger in all services that access PHI/PII
[ ] Call logPhiRead before returning patient data
[ ] Call logPhiWrite after create/update/delete operations
[ ] Use DataMasker for any logging of sensitive data
[ ] Configure SIEM integration for production
[ ] Create AuditLog table in hospital schema
[ ] Set up audit log retention policy (7 years for healthcare)
*/
