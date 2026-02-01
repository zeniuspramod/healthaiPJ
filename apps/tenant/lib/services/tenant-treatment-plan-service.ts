/**
 * Tenant Treatment Plan Service
 *
 * Service layer for treatment plan operations in the tenant portal.
 * Handles all database operations for treatment plans with tenant isolation.
 *
 * @module TenantTreatmentPlanService
 */

import { getTenantContext } from "@healthai/database"
import type { ApplicationTypes } from "@healthai/database"

type TreatmentPlan = ApplicationTypes.TreatmentPlan
namespace Prisma {
  export type TreatmentPlanWhereInput = ApplicationTypes.Prisma.TreatmentPlanWhereInput
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface TreatmentPlanFilters {
  patientId?: string
  doctorId?: string
  status?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface CreateTreatmentPlanInput {
  patientId: string
  doctorId: string
  diagnosis: string
  goals?: string
  medications?: string
  procedures?: string
  followUp?: string
  startDate: Date
  endDate?: Date | null
  status: string
}

export interface UpdateTreatmentPlanInput {
  diagnosis?: string
  goals?: string
  medications?: string
  procedures?: string
  followUp?: string
  startDate?: Date
  endDate?: Date | null
  status?: string
}

export interface TreatmentPlanWithRelations extends TreatmentPlan {
  patient?: {
    id: string
    firstName: string
    lastName: string
    dateOfBirth: Date | null
    gender: string | null
    mrn: string | null
  }
  doctor?: {
    id: string
    firstName: string
    lastName: string
  }
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class TenantTreatmentPlanService {
  /**
   * Find many treatment plans with filters and pagination
   */
  static async findMany(
    tenantId: string,
    filters: TreatmentPlanFilters = {}
  ): Promise<{ plans: TreatmentPlanWithRelations[]; total: number; page: number; pageSize: number }> {
    const { db } = await getTenantContext(tenantId)
    const { patientId, doctorId, status, search, page = 1, pageSize = 10 } = filters

    const where: Prisma.TreatmentPlanWhereInput = {
      tenantId,
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (doctorId) {
      where.doctorId = doctorId
    }

    if (status && status !== "all") {
      where.status = status
    }

    if (search) {
      where.OR = [
        { diagnosis: { contains: search, mode: "insensitive" } },
        { goals: { contains: search, mode: "insensitive" } },
        { medications: { contains: search, mode: "insensitive" } },
        { procedures: { contains: search, mode: "insensitive" } },
      ]
    }

    const [plans, total] = await Promise.all([
      db.treatmentPlan.findMany({
        where,
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              dateOfBirth: true,
              gender: true,
              mrn: true,
            },
          },
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          startDate: "desc",
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.treatmentPlan.count({ where }),
    ])

    return { plans, total, page, pageSize }
  }

  /**
   * Find a single treatment plan by ID
   */
  static async findById(tenantId: string, id: string): Promise<TreatmentPlanWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    const plan = await db.treatmentPlan.findFirst({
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
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return plan
  }

  /**
   * Create a new treatment plan
   */
  static async create(tenantId: string, data: CreateTreatmentPlanInput): Promise<TreatmentPlanWithRelations> {
    const { db } = await getTenantContext(tenantId)

    const plan = await db.treatmentPlan.create({
      data: {
        tenantId,
        patientId: data.patientId,
        doctorId: data.doctorId,
        diagnosis: data.diagnosis,
        goals: data.goals || "",
        medications: data.medications || "",
        procedures: data.procedures || "",
        followUp: data.followUp || "",
        startDate: data.startDate,
        endDate: data.endDate || null,
        status: data.status,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return plan
  }

  /**
   * Update an existing treatment plan
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateTreatmentPlanInput
  ): Promise<TreatmentPlanWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    // Verify plan exists and belongs to tenant
    const existing = await db.treatmentPlan.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return null
    }

    const plan = await db.treatmentPlan.update({
      where: { id },
      data: {
        diagnosis: data.diagnosis,
        goals: data.goals,
        medications: data.medications,
        procedures: data.procedures,
        followUp: data.followUp,
        startDate: data.startDate,
        endDate: data.endDate,
        status: data.status,
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    return plan
  }

  /**
   * Delete a treatment plan
   */
  static async delete(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getTenantContext(tenantId)

    // Verify plan exists and belongs to tenant
    const existing = await db.treatmentPlan.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return false
    }

    await db.treatmentPlan.delete({
      where: { id },
    })

    return true
  }

  /**
   * Get treatment plans for a specific patient
   */
  static async findByPatientId(tenantId: string, patientId: string): Promise<TreatmentPlanWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const plans = await db.treatmentPlan.findMany({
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
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        startDate: "desc",
      },
    })

    return plans
  }

  /**
   * Get active treatment plans for a patient
   */
  static async findActiveByPatientId(tenantId: string, patientId: string): Promise<TreatmentPlanWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const plans = await db.treatmentPlan.findMany({
      where: {
        tenantId,
        patientId,
        status: "active",
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            dateOfBirth: true,
            gender: true,
            mrn: true,
          },
        },
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        startDate: "desc",
      },
    })

    return plans
  }
}
