/**
 * Tenant Staff Service
 *
 * Purpose: Manage staff members with tenant isolation (Tenant Portal Specific)
 *
 * Responsibilities:
 * - CRUD operations for staff members
 * - Staff search and filtering
 * - Employee ID generation and validation
 * - Nested relations management (certifications, leave requests, attendance)
 *
 * Business Rules:
 * - Employee ID must be unique across tenant
 * - All operations must be tenant-isolated
 * - Staff members are linked to User accounts
 *
 * NOTE: This is the tenant portal-specific service. For shared services, see packages/services/src/
 */

import { getTenantContext } from "@healthai/database"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input types for staff service methods
 * Based on Prisma StaffMember schema
 */
export interface CreateStaffMemberInput {
  // User account fields (for reference, actual User creation handled separately)
  userId?: string

  // Department
  departmentId: string

  // Employee Information
  employeeId?: string // Auto-generated if not provided
  firstName: string
  lastName: string
  role: string
  position?: string
  specialization?: string

  // License & Qualifications
  licenseNumber?: string
  licenseExpiry?: Date | string
  qualifications?: string
  experience?: string

  // Employment Details
  joinDate: Date | string
  employmentType?: string
  salary?: number

  // Contact Information
  phone: string
  email: string
  address?: string

  // Personal Information
  dateOfBirth?: Date | string
  bloodType?: string

  // Emergency Contact
  emergencyContactName?: string
  emergencyContactRelationship?: string
  emergencyContactPhone?: string

  // Skills & Languages
  skills?: string[]
  languages?: string[]

  // Status
  status: string

  // Nested relations
  certifications?: Array<{
    name: string
    issuingBody: string
    issueDate: Date | string
    expiryDate?: Date | string
    licenseNumber?: string
    status?: string
    verificationUrl?: string
    attachments?: string[]
  }>
}

export interface UpdateStaffMemberInput {
  // Department
  departmentId?: string

  // Employee Information
  firstName?: string
  lastName?: string
  role?: string
  position?: string
  specialization?: string

  // License & Qualifications
  licenseNumber?: string
  licenseExpiry?: Date | string
  qualifications?: string
  experience?: string

  // Employment Details
  joinDate?: Date | string
  employmentType?: string
  salary?: number

  // Contact Information
  phone?: string
  email?: string
  address?: string

  // Personal Information
  dateOfBirth?: Date | string
  bloodType?: string

  // Emergency Contact
  emergencyContactName?: string
  emergencyContactRelationship?: string
  emergencyContactPhone?: string

  // Skills & Languages
  skills?: string[]
  languages?: string[]

  // Status
  status?: string
}

export interface StaffMemberFilters {
  search?: string
  departmentId?: string
  role?: string
  employmentType?: string
  status?: string
  page?: number
  limit?: number
}

export interface StaffMemberListResult {
  staffMembers: any[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TenantStaffService
 *
 * Handles all staff member-related operations with tenant isolation (Tenant Portal Specific)
 */
export class TenantStaffService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new staff member with nested relations
   *
   * @param tenantId - Tenant identifier
   * @param data - Staff member data
   * @returns Created staff member
   *
   * Business Logic:
   * - Auto-generates employee ID if not provided
   * - Creates nested relations in transaction
   *
   * Validations:
   * - Employee ID must be unique within tenant
   * - Required fields must be present
   * - Department must exist and belong to tenant
   */
  static async create(tenantId: string, data: CreateStaffMemberInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // 1. Employee ID Generation/Validation
    let employeeId = data.employeeId
    if (!employeeId) {
      // Generate employee ID
      const lastStaff = await db.staffMember.findFirst({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
      })

      const empNumber = lastStaff ? parseInt(lastStaff.employeeId.replace("EMP", "")) + 1 : 1
      employeeId = `EMP${empNumber.toString().padStart(6, "0")}`
    }

    // 2. Verify department exists and belongs to tenant
    const department = await db.department.findFirst({
      where: {
        id: data.departmentId,
        tenantId,
      },
    })

    if (!department) {
      throw new Error("Invalid department selected")
    }

    // 3. Destructure nested relations
    const { certifications, ...staffData } = data

    // 4. Create staff member with nested relations in transaction
    return db.$transaction(async (tx) => {
      const staffMember = await tx.staffMember.create({
        data: {
          ...staffData,
          employeeId,
          tenantId,
          joinDate: new Date(staffData.joinDate),
          dateOfBirth: staffData.dateOfBirth ? new Date(staffData.dateOfBirth) : undefined,
          licenseExpiry: staffData.licenseExpiry ? new Date(staffData.licenseExpiry) : undefined,

          // Nested creates for related entities
          certifications: certifications?.length
            ? {
                create: certifications.map((c) => ({
                  ...c,
                  issueDate: new Date(c.issueDate),
                  expiryDate: c.expiryDate ? new Date(c.expiryDate) : undefined,
                  status: c.status || "active",
                })),
              }
            : undefined,
        },
        include: {
          certifications: true,
          department: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      })

      return staffMember
    })
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find staff member by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Staff member ID
   * @returns Staff member or null
   */
  static async findById(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const staffMember = await db.staffMember.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            phone: true,
            avatar: true,
            isActive: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        certifications: {
          where: { status: "active" },
          orderBy: { expiryDate: "asc" },
        },
      },
    })

    return staffMember
  }

  /**
   * Find staff member by employee ID
   *
   * @param tenantId - Tenant identifier
   * @param employeeId - Employee ID
   * @returns Staff member or null
   */
  static async findByEmployeeId(tenantId: string, employeeId: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const staffMember = await db.staffMember.findFirst({
      where: { employeeId, tenantId },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return staffMember
  }

  /**
   * Find staff member by user ID
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns Staff member or null
   */
  static async findByUserId(tenantId: string, userId: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const staffMember = await db.staffMember.findFirst({
      where: { userId, tenantId },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return staffMember
  }

  /**
   * Find multiple staff members with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Paginated staff member list
   */
  static async findMany(tenantId: string, filters: StaffMemberFilters = {}): Promise<StaffMemberListResult> {
    const { db } = await getTenantContext(tenantId)

    const { search, departmentId, role, employmentType, status, page = 1, limit = 20 } = filters

    // Build where clause
    const where: any = {
      tenantId,
      // Only show staff members with user accounts (filter out incomplete/orphaned records)
      userId: { not: null },
    }

    // Apply search filter
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { employeeId: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ]
    }

    // Apply department filter
    if (departmentId) {
      where.departmentId = departmentId
    }

    // Apply role filter
    if (role) {
      where.role = role
    }

    // Apply employment type filter
    if (employmentType) {
      where.employmentType = employmentType
    }

    // Apply status filter
    if (status) {
      where.status = status
    }

    // Execute queries in parallel
    const [total, staffMembers] = await Promise.all([
      db.staffMember.count({ where }),
      db.staffMember.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              role: true,
              phone: true,
              avatar: true,
              isActive: true,
            },
          },
          department: {
            select: {
              id: true,
              name: true,
            },
          },
          certifications: {
            where: { status: "active" },
            orderBy: { expiryDate: "asc" },
          },
        },
      }),
    ])

    return {
      staffMembers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  /**
   * Find staff member with relations
   *
   * @param tenantId - Tenant identifier
   * @param id - Staff member ID
   * @param options - Include options
   * @returns Staff member with relations or null
   */
  static async findByIdWithRelations(
    tenantId: string,
    id: string,
    options: {
      includeCertifications?: boolean
      includeLeaveRequests?: boolean
      includeAttendances?: boolean
      includeShifts?: boolean
      includeUser?: boolean
    } = {}
  ): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const include: any = {
      department: {
        select: {
          id: true,
          name: true,
        },
      },
    }

    if (options.includeCertifications) {
      include.certifications = {
        orderBy: { expiryDate: "asc" },
      }
    }

    if (options.includeLeaveRequests) {
      include.leaveRequests = {
        orderBy: { startDate: "desc" },
        take: 20,
      }
    }

    if (options.includeAttendances) {
      include.attendances = {
        orderBy: { date: "desc" },
        take: 30,
      }
    }

    if (options.includeShifts) {
      include.shifts = {
        orderBy: { startTime: "desc" },
        take: 20,
      }
    }

    if (options.includeUser) {
      include.user = {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          phone: true,
          avatar: true,
          isActive: true,
        },
      }
    }

    const staffMember = await db.staffMember.findFirst({
      where: {
        id,
        tenantId,
      },
      include,
    })

    return staffMember
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update staff member
   *
   * @param tenantId - Tenant identifier
   * @param id - Staff member ID
   * @param data - Update data
   * @returns Updated staff member
   */
  static async update(tenantId: string, id: string, data: UpdateStaffMemberInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify staff member exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Staff member not found")
    }

    // If department is being updated, verify it exists and belongs to tenant
    if (data.departmentId) {
      const department = await db.department.findFirst({
        where: {
          id: data.departmentId,
          tenantId,
        },
      })

      if (!department) {
        throw new Error("Invalid department selected")
      }
    }

    // Prepare update data
    const updateData: any = { ...data }

    // Convert date strings to Date objects
    if (data.joinDate) {
      updateData.joinDate = new Date(data.joinDate)
    }

    if (data.dateOfBirth) {
      updateData.dateOfBirth = new Date(data.dateOfBirth)
    }

    if (data.licenseExpiry) {
      updateData.licenseExpiry = new Date(data.licenseExpiry)
    }

    // Update staff member
    const updated = await db.staffMember.update({
      where: { id },
      data: updateData,
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
        certifications: {
          where: { status: "active" },
          orderBy: { expiryDate: "asc" },
        },
      },
    })

    return updated
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete staff member (soft delete by setting status to inactive)
   *
   * @param tenantId - Tenant identifier
   * @param id - Staff member ID
   * @returns Updated staff member
   */
  static async delete(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify staff member exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Staff member not found")
    }

    // Soft delete by setting status to inactive
    const deleted = await db.staffMember.update({
      where: { id },
      data: { status: "inactive" },
    })

    return deleted
  }

  /**
   * Hard delete staff member (use with caution)
   *
   * @param tenantId - Tenant identifier
   * @param id - Staff member ID
   * @returns Deleted staff member
   */
  static async hardDelete(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify staff member exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Staff member not found")
    }

    // Hard delete (cascade will delete related records)
    const deleted = await db.staffMember.delete({
      where: { id },
    })

    return deleted
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Search staff members by name or employee ID
   *
   * @param tenantId - Tenant identifier
   * @param query - Search query
   * @param limit - Maximum results
   * @returns Array of staff members
   */
  static async search(tenantId: string, query: string, limit: number = 10): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const staffMembers = await db.staffMember.findMany({
      where: {
        tenantId,
        OR: [
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { employeeId: { contains: query, mode: "insensitive" } },
        ],
      },
      take: limit,
      orderBy: { lastName: "asc" },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return staffMembers
  }

  /**
   * Get staff member statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Staff member statistics
   */
  static async getStatistics(tenantId: string): Promise<{
    total: number
    byDepartment: Record<string, number>
    byRole: Record<string, number>
    byEmploymentType: Record<string, number>
    byStatus: Record<string, number>
  }> {
    const { db } = await getTenantContext(tenantId)

    const [total, byDepartment, byRole, byEmploymentType, byStatus] = await Promise.all([
      db.staffMember.count({ where: { tenantId } }),
      db.staffMember.groupBy({
        by: ["departmentId"],
        where: { tenantId },
        _count: true,
      }),
      db.staffMember.groupBy({
        by: ["role"],
        where: { tenantId },
        _count: true,
      }),
      db.staffMember.groupBy({
        by: ["employmentType"],
        where: { tenantId, employmentType: { not: null } },
        _count: true,
      }),
      db.staffMember.groupBy({
        by: ["status"],
        where: { tenantId },
        _count: true,
      }),
    ])

    return {
      total,
      byDepartment: Object.fromEntries(byDepartment.map((d) => [d.departmentId, d._count])),
      byRole: Object.fromEntries(byRole.map((r) => [r.role, r._count])),
      byEmploymentType: Object.fromEntries(byEmploymentType.map((e) => [e.employmentType || "unknown", e._count])),
      byStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count])),
    }
  }

  /**
   * Get staff members by department
   *
   * @param tenantId - Tenant identifier
   * @param departmentId - Department ID
   * @returns Array of staff members
   */
  static async findByDepartment(tenantId: string, departmentId: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const staffMembers = await db.staffMember.findMany({
      where: {
        tenantId,
        departmentId,
        status: "active",
      },
      orderBy: { lastName: "asc" },
      include: {
        certifications: {
          where: { status: "active" },
        },
      },
    })

    return staffMembers
  }

  /**
   * Get staff members by role
   *
   * @param tenantId - Tenant identifier
   * @param role - Role
   * @returns Array of staff members
   */
  static async findByRole(tenantId: string, role: string): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const staffMembers = await db.staffMember.findMany({
      where: {
        tenantId,
        role,
        status: "active",
      },
      orderBy: { lastName: "asc" },
      include: {
        department: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    })

    return staffMembers
  }
}
