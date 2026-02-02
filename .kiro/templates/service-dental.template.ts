/**
 * Dental Service Template
 * 
 * MANDATORY: All dental service classes MUST follow this exact structure
 * 
 * CRITICAL ISOLATION RULES:
 * 1. Use getDentalTenantContext() ONLY (never getTenantContext or getDiagnosticTenantContext)
 * 2. Can import from core services ONLY
 * 3. NEVER import from hospital/ or diagnostic/ folders
 * 4. Extend core service classes when appropriate
 * 5. Keep dental-specific logic isolated
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Fill in the [PLACEHOLDERS]
 * 3. Use ONLY types from dental schema
 * 4. Follow dental isolation strategy
 * 5. Use transactions for multi-step operations
 * 6. Keep methods focused (single responsibility)
 */

import { getDentalTenantContext } from '@healthai/database'
// ✅ ALLOWED: Import from core services
// import { AppointmentService } from '../../core/appointment'
// import { PatientService } from '../../core/patient'

// ✅ ALLOWED: Import from integration services
// import { TwilioService } from '../../core/integration/twilio'
// import { EmailService } from '../../core/integration/email'

// ❌ FORBIDDEN: Import from hospital or diagnostic
// import { HospitalService } from '../../hospital/...'
// import { DiagnosticService } from '../../diagnostic/...'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Input types for service methods
 * Use ONLY fields that exist in dental Prisma schema
 */
export interface Create[ModelName]Input {
  // Required fields
  // [fieldName]: [type]
  
  // Optional fields
  // [fieldName]?: [type]
  
  // Dental-specific fields
  // toothNumber?: number
  // surfaces?: string[]
  // procedureCode?: string
  
  // Example:
  // patientId: string
  // providerId: string
  // startTime: Date
  // duration: number
  // toothNumbers?: number[]
  // procedureCodes?: string[]
}

export interface Update[ModelName]Input {
  // All fields optional for partial updates
  // [fieldName]?: [type]
}

export interface [ModelName]Filters {
  // Filter fields
  // [filterName]?: [type]
  
  // Common filters
  // search?: string
  // isActive?: boolean
  // startDate?: Date
  // endDate?: Date
  
  // Dental-specific filters
  // toothNumber?: number
  // procedureCode?: string
  // providerId?: string
}

// ============================================================================
// SECTION 2: SERVICE CLASS (Required)
// ============================================================================

/**
 * [ModelName]Service
 * 
 * Purpose: [WHAT_THIS_SERVICE_DOES]
 * 
 * Domain: Dental
 * Isolation: Uses getDentalTenantContext() only
 * 
 * Responsibilities:
 * - [RESPONSIBILITY_1]
 * - [RESPONSIBILITY_2]
 * - [RESPONSIBILITY_3]
 * 
 * Business Rules:
 * - [RULE_1]
 * - [RULE_2]
 * - [RULE_3]
 * 
 * Dental-Specific Logic:
 * - [DENTAL_LOGIC_1]
 * - [DENTAL_LOGIC_2]
 */
export class [ModelName]Service {
  
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new [model_name]
   * 
   * @param tenantId - Tenant identifier (dental practice)
   * @param data - [Model_name] data
   * @returns Created [model_name]
   * 
   * Business Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   * 
   * Dental-Specific Logic:
   * - [DENTAL_LOGIC_1]
   * - [DENTAL_LOGIC_2]
   * 
   * Validations:
   * - [VALIDATION_1]
   * - [VALIDATION_2]
   * 
   * Side Effects:
   * - [SIDE_EFFECT_1]
   * - [SIDE_EFFECT_2]
   */
  static async create(
    tenantId: string,
    data: Create[ModelName]Input
  ): Promise<any> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Validation (if needed)
    // if (!data.[field]) {
    //   throw new Error('[Field] is required')
    // }

    // Dental-specific validation
    // if (data.toothNumber && (data.toothNumber < 1 || data.toothNumber > 32)) {
    //   throw new Error('Invalid tooth number')
    // }

    // Business logic (if needed)
    // const [computed_value] = this.[helper_method](data)

    // Database operation with transaction (if multi-step)
    return db.$transaction(async (tx) => {
      // Step 1: Create main record
      const [model_name] = await tx.[model_name].create({
        data: {
          tenantId,
          // [FIELD_NAME]: data.[field_name],
          // RULE: Use ONLY fields from dental Prisma schema
        }
      })

      // Step 2: Create related records (if needed)
      // if (data.[related_data]) {
      //   await tx.[related_model].create({
      //     data: {
      //       [model_name]Id: [model_name].id,
      //       tenantId,
      //       ...
      //     }
      //   })
      // }

      // Step 3: Side effects (if needed)
      // await this.[emit_event]([model_name])

      return [model_name]
    })
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find [model_name] by ID
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @returns [Model_name] or null
   * 
   * Tenant Isolation: Enforced by tenantId filter
   */
  static async findById(
    tenantId: string,
    id: string
  ): Promise<any | null> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    const [model_name] = await db.[model_name].findUnique({
      where: { 
        id, 
        tenantId // ✅ CRITICAL: Always filter by tenantId
      },
      include: {
        // Include related dental data
        // toothChart: true,
        // procedures: true,
      }
    })

    return [model_name]
  }

  /**
   * Find multiple [model_name]s with filters
   * 
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of [model_name]s
   * 
   * Tenant Isolation: Enforced by tenantId filter
   */
  static async findMany(
    tenantId: string,
    filters: [ModelName]Filters = {}
  ): Promise<any[]> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Build where clause
    const where: any = { 
      tenantId // ✅ CRITICAL: Always filter by tenantId
    }

    // Apply filters
    // if (filters.[filter_name] !== undefined) {
    //   where.[field_name] = filters.[filter_name]
    // }

    // Dental-specific filters
    // if (filters.toothNumber) {
    //   where.toothNumber = filters.toothNumber
    // }

    // if (filters.procedureCode) {
    //   where.procedureCode = filters.procedureCode
    // }

    // Search filter
    // if (filters.search) {
    //   where.OR = [
    //     { [field1]: { contains: filters.search, mode: 'insensitive' } },
    //     { [field2]: { contains: filters.search, mode: 'insensitive' } }
    //   ]
    // }

    const [model_name]s = await db.[model_name].findMany({
      where,
      include: {
        // Include related dental data
      },
      orderBy: { createdAt: 'desc' }
    })

    return [model_name]s
  }

  /**
   * Find with pagination
   * 
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @param page - Page number (default: 1)
   * @param limit - Records per page (default: 10)
   * @returns Paginated results
   */
  static async findManyPaginated(
    tenantId: string,
    filters: [ModelName]Filters = {},
    page: number = 1,
    limit: number = 10
  ): Promise<{
    data: any[]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Build where clause (same as findMany)
    const where: any = { tenantId }
    // Apply filters...

    // Execute count and query in parallel
    const [data, total] = await Promise.all([
      db.[model_name].findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' }
      }),
      db.[model_name].count({ where })
    ])

    return {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update [model_name]
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @param data - Update data
   * @returns Updated [model_name]
   * 
   * Business Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   * 
   * Tenant Isolation: Enforced by tenantId filter
   */
  static async update(
    tenantId: string,
    id: string,
    data: Update[ModelName]Input
  ): Promise<any> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Verify exists and belongs to tenant
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error('[Model_name] not found')
    }

    // Business logic (if needed)
    // if (data.[field] && existing.[field] !== data.[field]) {
    //   // Handle change
    // }

    // Update with transaction (if multi-step)
    return db.$transaction(async (tx) => {
      const updated = await tx.[model_name].update({
        where: { 
          id, 
          tenantId // ✅ CRITICAL: Always filter by tenantId
        },
        data: {
          // [FIELD_NAME]: data.[field_name],
          // RULE: Use ONLY fields from dental Prisma schema
        }
      })

      // Update related records (if needed)
      // ...

      return updated
    })
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete [model_name] (soft delete preferred)
   * 
   * @param tenantId - Tenant identifier
   * @param id - [Model_name] ID
   * @returns Deleted [model_name]
   * 
   * Tenant Isolation: Enforced by tenantId filter
   */
  static async delete(
    tenantId: string,
    id: string
  ): Promise<any> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Verify exists and belongs to tenant
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error('[Model_name] not found')
    }

    // Soft delete (preferred)
    const deleted = await db.[model_name].update({
      where: { 
        id, 
        tenantId // ✅ CRITICAL: Always filter by tenantId
      },
      data: { isActive: false }
    })

    // Hard delete (use only if necessary)
    // const deleted = await db.[model_name].delete({
    //   where: { id, tenantId }
    // })

    return deleted
  }

  // ==========================================================================
  // DENTAL-SPECIFIC BUSINESS LOGIC
  // ==========================================================================

  /**
   * [Dental_business_operation]
   * 
   * @param tenantId - Tenant identifier
   * @param [params] - Operation parameters
   * @returns [Result]
   * 
   * Dental-Specific Logic:
   * - [LOGIC_1]
   * - [LOGIC_2]
   * 
   * Example: 
   * - calculateTreatmentCost
   * - validateToothChart
   * - generateTreatmentPlan
   * - checkInsuranceCoverage
   */
  static async [dentalBusinessOperation](
    tenantId: string,
    // [params]
  ): Promise<any> {
    // ✅ CORRECT: Use dental context
    const { db } = await getDentalTenantContext(tenantId)

    // Use transaction for multi-step operations
    return db.$transaction(async (tx) => {
      // Step 1: [DESCRIPTION]
      // const [result1] = await tx.[model].operation()

      // Step 2: [DESCRIPTION]
      // const [result2] = await tx.[model].operation()

      // Step 3: [DESCRIPTION]
      // return [final_result]
    })
  }

  // ==========================================================================
  // HELPER METHODS (Private)
  // ==========================================================================

  /**
   * [Helper_method_name]
   * 
   * @param [params] - Helper parameters
   * @returns [Result]
   * 
   * Purpose: [WHAT_THIS_HELPER_DOES]
   * 
   * Example:
   * - validateToothNumber
   * - calculateProcedureDuration
   * - formatProcedureCode
   */
  private static [helperMethod](
    // [params]
  ): any {
    // Helper logic
  }

  /**
   * Validate tooth number (1-32)
   * 
   * @param toothNumber - Tooth number to validate
   * @returns True if valid
   */
  private static validateToothNumber(toothNumber: number): boolean {
    return toothNumber >= 1 && toothNumber <= 32
  }

  /**
   * Validate tooth surfaces
   * 
   * @param surfaces - Array of surface codes (M, O, D, B, L)
   * @returns True if valid
   */
  private static validateToothSurfaces(surfaces: string[]): boolean {
    const validSurfaces = ['M', 'O', 'D', 'B', 'L']
    return surfaces.every(s => validSurfaces.includes(s.toUpperCase()))
  }
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Type definitions complete
// [ ] Section 2: Service class complete
// [ ] Uses getDentalTenantContext() only
// [ ] No imports from hospital/ or diagnostic/
// [ ] Only imports from core/ services
// [ ] CRUD operations implemented
// [ ] Pagination implemented
// [ ] Dental-specific business logic
// [ ] Transactions used for multi-step ops
// [ ] Error handling present
// [ ] JSDoc comments complete
// [ ] Helper methods private
// [ ] Tenant isolation enforced (tenantId filter)
// [ ] Tooth number validation (if applicable)
// [ ] Procedure code validation (if applicable)

// ============================================================================
// ISOLATION VERIFICATION
// ============================================================================
// ✅ Uses getDentalTenantContext() only
// ✅ No imports from hospital/ folder
// ✅ No imports from diagnostic/ folder
// ✅ Only imports from core/ services
// ✅ All queries filter by tenantId
// ✅ Dental-specific fields used correctly
// ✅ No cross-domain data access

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: DentalAppointmentService

import { getDentalTenantContext } from '@healthai/database'
import { AppointmentService } from '../../core/appointment'
import { TwilioService } from '../../core/integration/twilio'

export interface CreateDentalAppointmentInput {
  patientId: string
  providerId: string
  startTime: Date
  duration: number
  appointmentType: string
  toothNumbers?: number[]
  procedureCodes?: string[]
  operatoryId?: string
  notes?: string
}

export interface DentalAppointmentFilters {
  providerId?: string
  patientId?: string
  startDate?: Date
  endDate?: Date
  status?: string
  toothNumber?: number
}

export class DentalAppointmentService extends AppointmentService {
  static async create(
    tenantId: string,
    data: CreateDentalAppointmentInput
  ): Promise<any> {
    const { db } = await getDentalTenantContext(tenantId)

    // Validate tooth numbers
    if (data.toothNumbers) {
      for (const toothNumber of data.toothNumbers) {
        if (!this.validateToothNumber(toothNumber)) {
          throw new Error(`Invalid tooth number: ${toothNumber}`)
        }
      }
    }

    // Check for conflicts
    const conflicts = await this.checkConflicts(tenantId, data)
    if (conflicts.length > 0) {
      throw new Error('Time slot already booked')
    }

    return db.$transaction(async (tx) => {
      // Create appointment
      const appointment = await tx.appointment.create({
        data: {
          tenantId,
          patientId: data.patientId,
          providerId: data.providerId,
          startTime: data.startTime,
          duration: data.duration,
          appointmentType: data.appointmentType,
          operatoryId: data.operatoryId,
          notes: data.notes,
          metadata: {
            toothNumbers: data.toothNumbers,
            procedureCodes: data.procedureCodes
          }
        }
      })

      // Create reminder
      await tx.reminder.create({
        data: {
          appointmentId: appointment.id,
          tenantId,
          scheduledFor: new Date(appointment.startTime.getTime() - 24 * 60 * 60 * 1000),
          type: 'sms'
        }
      })

      // Send confirmation (async, don't wait)
      TwilioService.sendSMS(
        patient.phone,
        `Appointment confirmed for ${formatDate(appointment.startTime)}`
      ).catch(err => console.error('Failed to send SMS:', err))

      return appointment
    })
  }

  static async findMany(
    tenantId: string,
    filters: DentalAppointmentFilters = {}
  ): Promise<any[]> {
    const { db } = await getDentalTenantContext(tenantId)

    const where: any = { tenantId }

    if (filters.providerId) {
      where.providerId = filters.providerId
    }

    if (filters.patientId) {
      where.patientId = filters.patientId
    }

    if (filters.startDate || filters.endDate) {
      where.startTime = {}
      if (filters.startDate) {
        where.startTime.gte = filters.startDate
      }
      if (filters.endDate) {
        where.startTime.lte = filters.endDate
      }
    }

    if (filters.toothNumber) {
      where.metadata = {
        path: ['toothNumbers'],
        array_contains: filters.toothNumber
      }
    }

    return db.appointment.findMany({
      where,
      include: {
        patient: true,
        provider: true,
        operatory: true
      },
      orderBy: { startTime: 'asc' }
    })
  }

  private static validateToothNumber(toothNumber: number): boolean {
    return toothNumber >= 1 && toothNumber <= 32
  }

  private static async checkConflicts(
    tenantId: string,
    data: CreateDentalAppointmentInput
  ): Promise<any[]> {
    const { db } = await getDentalTenantContext(tenantId)

    const endTime = new Date(data.startTime.getTime() + data.duration * 60000)

    return db.appointment.findMany({
      where: {
        tenantId,
        providerId: data.providerId,
        startTime: {
          lt: endTime
        },
        endTime: {
          gt: data.startTime
        }
      }
    })
  }
}
*/
