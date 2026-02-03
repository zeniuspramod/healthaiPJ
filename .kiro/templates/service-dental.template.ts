/**
 * Dental Service Template
 * 
 * This template provides the structure for dental-specific service classes.
 * 
 * CRITICAL RULES:
 * - MUST use getDentalTenantContext() only
 * - MUST NOT import from hospital/ or diagnostic/
 * - MUST enforce tenant isolation
 * - CAN extend core services
 * - CAN use integration services (Twilio, Razorpay, etc.)
 */

import { getDentalTenantContext } from '@healthai/database';
// ✅ Can import from core services
// import { BaseService } from '../../core/base';
// ✅ Can import integration services
// import { TwilioService } from '../../core/integration/twilio';

// ❌ FORBIDDEN: Do not import from hospital or diagnostic
// import { HospitalService } from '../../hospital/...';
// import { DiagnosticService } from '../../diagnostic/...';

/**
 * {Resource}Service
 * 
 * Handles all business logic for {resource} management in dental portal.
 * 
 * @example
 * ```typescript
 * const {resources} = await {Resource}Service.findMany(tenantId, page, limit);
 * const {resource} = await {Resource}Service.create(tenantId, data);
 * ```
 */
export class {Resource}Service {
  /**
   * Find many {resources} with pagination
   * 
   * @param tenantId - Tenant identifier
   * @param page - Page number (default: 1)
   * @param limit - Items per page (default: 10)
   * @param filters - Optional filters
   * @returns Paginated list of {resources}
   */
  static async findMany(
    tenantId: string,
    page: number = 1,
    limit: number = 10,
    filters?: {
      search?: string;
      status?: string;
      // Add more filters
    }
  ): Promise<{
    data: {Resource}[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  }> {
    // 1. Get dental database context
    const { db } = await getDentalTenantContext(tenantId);
    
    // 2. Build where clause with tenant isolation
    const where: any = { tenantId };
    
    // Add filters
    if (filters?.search) {
      where.OR = [
        { field1: { contains: filters.search, mode: 'insensitive' } },
        { field2: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    
    if (filters?.status) {
      where.status = filters.status;
    }
    
    // 3. Query with pagination
    const [data, total] = await Promise.all([
      db.{resource}.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
        // Include related data if needed
        // include: { relatedModel: true },
      }),
      db.{resource}.count({ where }),
    ]);
    
    // 4. Return with pagination metadata
    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }
  
  /**
   * Find single {resource} by ID
   * 
   * @param tenantId - Tenant identifier
   * @param id - Resource ID
   * @returns {Resource} or null if not found
   */
  static async findById(
    tenantId: string,
    id: string
  ): Promise<{Resource} | null> {
    const { db } = await getDentalTenantContext(tenantId);
    
    return db.{resource}.findUnique({
      where: { id, tenantId }, // CRITICAL: Always include tenantId
      // Include related data if needed
      // include: { relatedModel: true },
    });
  }
  
  /**
   * Create new {resource}
   * 
   * @param tenantId - Tenant identifier
   * @param data - {Resource} data
   * @returns Created {resource}
   * @throws ValidationError if data is invalid
   * @throws ConflictError if duplicate exists
   */
  static async create(
    tenantId: string,
    data: Create{Resource}Input
  ): Promise<{Resource}> {
    // 1. Validate input
    const validation = Create{Resource}Schema.safeParse(data);
    if (!validation.success) {
      throw new ValidationError('Invalid {resource} data', validation.error.errors);
    }
    
    // 2. Get dental database context
    const { db } = await getDentalTenantContext(tenantId);
    
    // 3. Check for duplicates (if applicable)
    const existing = await db.{resource}.findFirst({
      where: {
        tenantId,
        // Add unique field check
        // field2: data.field2,
      },
    });
    
    if (existing) {
      throw new ConflictError('{Resource} with this field already exists');
    }
    
    // 4. Create {resource}
    const {resource} = await db.{resource}.create({
      data: {
        ...validation.data,
        tenantId, // CRITICAL: Always set tenantId
      },
    });
    
    // 5. Optional: Send notifications, log audit, etc.
    // await this.sendNotification(tenantId, {resource});
    // await this.logAudit(tenantId, 'create', {resource}.id);
    
    return {resource};
  }
  
  /**
   * Update {resource}
   * 
   * @param tenantId - Tenant identifier
   * @param id - Resource ID
   * @param data - Update data
   * @returns Updated {resource}
   * @throws NotFoundError if {resource} doesn't exist
   * @throws ValidationError if data is invalid
   */
  static async update(
    tenantId: string,
    id: string,
    data: Update{Resource}Input
  ): Promise<{Resource}> {
    // 1. Validate input
    const validation = Update{Resource}Schema.safeParse(data);
    if (!validation.success) {
      throw new ValidationError('Invalid update data', validation.error.errors);
    }
    
    // 2. Get dental database context
    const { db } = await getDentalTenantContext(tenantId);
    
    // 3. Check if {resource} exists
    const existing = await db.{resource}.findUnique({
      where: { id, tenantId }, // CRITICAL: Include tenantId
    });
    
    if (!existing) {
      throw new NotFoundError('{Resource} not found');
    }
    
    // 4. Update {resource}
    const updated = await db.{resource}.update({
      where: { id, tenantId }, // CRITICAL: Include tenantId
      data: validation.data,
    });
    
    // 5. Optional: Send notifications, log audit, etc.
    // await this.sendNotification(tenantId, updated);
    // await this.logAudit(tenantId, 'update', updated.id);
    
    return updated;
  }
  
  /**
   * Delete {resource}
   * 
   * @param tenantId - Tenant identifier
   * @param id - Resource ID
   * @returns Deleted {resource}
   * @throws NotFoundError if {resource} doesn't exist
   * @throws ConflictError if {resource} has dependencies
   */
  static async delete(
    tenantId: string,
    id: string
  ): Promise<{Resource}> {
    const { db } = await getDentalTenantContext(tenantId);
    
    // 1. Check if {resource} exists
    const existing = await db.{resource}.findUnique({
      where: { id, tenantId }, // CRITICAL: Include tenantId
      // Include related data to check dependencies
      // include: { relatedModel: true },
    });
    
    if (!existing) {
      throw new NotFoundError('{Resource} not found');
    }
    
    // 2. Check for dependencies
    // if (existing.relatedModel.length > 0) {
    //   throw new ConflictError('Cannot delete {resource} with related records');
    // }
    
    // 3. Delete {resource}
    const deleted = await db.{resource}.delete({
      where: { id, tenantId }, // CRITICAL: Include tenantId
    });
    
    // 4. Optional: Log audit
    // await this.logAudit(tenantId, 'delete', deleted.id);
    
    return deleted;
  }
  
  // ═══════════════════════════════════════════════════════════
  // DENTAL-SPECIFIC METHODS
  // Add dental-specific business logic here
  // ═══════════════════════════════════════════════════════════
  
  /**
   * Example: Validate tooth numbers
   */
  private static validateToothNumbers(toothNumbers: number[]): void {
    for (const num of toothNumbers) {
      if (num < 1 || num > 32) {
        throw new ValidationError(`Invalid tooth number: ${num}. Must be 1-32.`);
      }
    }
  }
  
  /**
   * Example: Validate procedure codes
   */
  private static async validateProcedureCodes(
    tenantId: string,
    codes: string[]
  ): Promise<void> {
    const { db } = await getDentalTenantContext(tenantId);
    
    for (const code of codes) {
      const procedure = await db.procedure.findFirst({
        where: { code, tenantId },
      });
      
      if (!procedure) {
        throw new ValidationError(`Invalid procedure code: ${code}`);
      }
    }
  }
  
  // ═══════════════════════════════════════════════════════════
  // HELPER METHODS
  // ═══════════════════════════════════════════════════════════
  
  /**
   * Send notification (example)
   */
  private static async sendNotification(
    tenantId: string,
    {resource}: {Resource}
  ): Promise<void> {
    // Use integration service
    // const twilio = new TwilioService();
    // await twilio.sendSMS(phone, message);
  }
  
  /**
   * Log audit trail (example)
   */
  private static async logAudit(
    tenantId: string,
    action: string,
    resourceId: string
  ): Promise<void> {
    const { db } = await getDentalTenantContext(tenantId);
    
    await db.auditLog.create({
      data: {
        tenantId,
        action,
        resourceType: '{resource}',
        resourceId,
        timestamp: new Date(),
      },
    });
  }
}

// ═══════════════════════════════════════════════════════════
// CUSTOM ERROR CLASSES
// ═══════════════════════════════════════════════════════════

export class ValidationError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

// ═══════════════════════════════════════════════════════════
// TYPE DEFINITIONS
// ═══════════════════════════════════════════════════════════

export interface {Resource} {
  id: string;
  tenantId: string;
  // Add fields
  createdAt: Date;
  updatedAt: Date;
}

export interface Create{Resource}Input {
  // Required fields only
}

export interface Update{Resource}Input {
  // All fields optional
}

// ═══════════════════════════════════════════════════════════
// VALIDATION SCHEMAS
// ═══════════════════════════════════════════════════════════

import { z } from 'zod';

export const Create{Resource}Schema = z.object({
  // Define validation rules
  field1: z.string().min(1).max(50),
  field2: z.string().email(),
  field3: z.date().max(new Date()),
});

export const Update{Resource}Schema = Create{Resource}Schema.partial();
