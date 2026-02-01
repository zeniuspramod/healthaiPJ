/**
 * Tenant Referral Service
 *
 * Service layer for referral operations in the tenant portal.
 * Handles all database operations for referrals with tenant isolation.
 *
 * @module TenantReferralService
 */

import { getTenantContext } from "@healthai/database"
import type { ApplicationTypes } from "@healthai/database"

type Referral = ApplicationTypes.Referral
namespace Prisma {
  export type ReferralWhereInput = ApplicationTypes.Prisma.ReferralWhereInput
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface ReferralFilters {
  patientId?: string
  status?: string
  priority?: string
  urgency?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface CreateReferralInput {
  patientId: string
  referringDoctorId: string
  specialtyRequired?: string
  reason: string
  urgency: string
  status?: string
  referralDate?: Date
  appointmentDate?: Date | null
  notes?: string
}

export interface UpdateReferralInput {
  specialtyRequired?: string
  reason?: string
  urgency?: string
  status?: string
  appointmentDate?: Date | null
  notes?: string
}

export interface ReferralWithRelations extends Referral {
  patient?: {
    id: string
    firstName: string
    lastName: string
    mrn: string | null
    dateOfBirth: Date | null
  }
  referringDoctor?: {
    id: string
    firstName: string
    lastName: string
  } | null
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class TenantReferralService {
  /**
   * Find many referrals with filters and pagination
   */
  static async findMany(
    tenantId: string,
    filters: ReferralFilters = {}
  ): Promise<{ referrals: ReferralWithRelations[]; total: number; page: number; pageSize: number }> {
    const { db } = await getTenantContext(tenantId)
    const { patientId, status, priority, urgency, search, page = 1, pageSize = 10 } = filters

    const where: Prisma.ReferralWhereInput = {
      tenantId,
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (status) {
      where.status = status
    }

    if (priority) {
      where.urgency = priority
    }

    if (urgency) {
      where.urgency = urgency
    }

    if (search) {
      where.OR = [
        { reason: { contains: search, mode: "insensitive" } },
        { specialtyRequired: { contains: search, mode: "insensitive" } },
        { notes: { contains: search, mode: "insensitive" } },
      ]
    }

    const [referrals, total] = await Promise.all([
      db.referral.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              mrn: true,
              dateOfBirth: true,
            },
          },
          referringDoctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.referral.count({ where }),
    ])

    return { referrals, total, page, pageSize }
  }

  /**
   * Find a single referral by ID
   */
  static async findById(tenantId: string, id: string): Promise<ReferralWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    const referral = await db.referral.findFirst({
      where: {
        id,
        tenantId,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        referringDoctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return referral
  }

  /**
   * Create a new referral
   */
  static async create(tenantId: string, data: CreateReferralInput): Promise<ReferralWithRelations> {
    const { db } = await getTenantContext(tenantId)

    const referral = await db.referral.create({
      data: {
        tenantId,
        patientId: data.patientId,
        referringDoctorId: data.referringDoctorId,
        specialtyRequired: data.specialtyRequired || "General",
        reason: data.reason,
        urgency: data.urgency,
        status: data.status || "pending",
        referralDate: data.referralDate || new Date(),
        appointmentDate: data.appointmentDate || null,
        notes: data.notes || "",
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        referringDoctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return referral
  }

  /**
   * Update an existing referral
   */
  static async update(tenantId: string, id: string, data: UpdateReferralInput): Promise<ReferralWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    // Verify referral exists and belongs to tenant
    const existing = await db.referral.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return null
    }

    const referral = await db.referral.update({
      where: { id },
      data: {
        specialtyRequired: data.specialtyRequired,
        reason: data.reason,
        urgency: data.urgency,
        status: data.status,
        appointmentDate: data.appointmentDate,
        notes: data.notes,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        referringDoctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return referral
  }

  /**
   * Delete a referral
   */
  static async delete(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getTenantContext(tenantId)

    // Verify referral exists and belongs to tenant
    const existing = await db.referral.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return false
    }

    await db.referral.delete({
      where: { id },
    })

    return true
  }

  /**
   * Get referrals for a specific patient
   */
  static async findByPatientId(tenantId: string, patientId: string): Promise<ReferralWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const referrals = await db.referral.findMany({
      where: {
        tenantId,
        patientId,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        referringDoctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return referrals
  }

  /**
   * Get pending referrals
   */
  static async findPending(tenantId: string): Promise<ReferralWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const referrals = await db.referral.findMany({
      where: {
        tenantId,
        status: "pending",
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
            dateOfBirth: true,
          },
        },
        referringDoctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return referrals
  }
}
