/**
 * Tenant Outpatient Visit Service
 *
 * Service layer for outpatient visit operations in the tenant portal.
 * Handles all database operations for outpatient visits with tenant isolation.
 *
 * @module TenantOutpatientVisitService
 */

import { getTenantContext } from "@healthai/database"
import type { ApplicationTypes } from "@healthai/database"

type OutpatientVisit = ApplicationTypes.OutpatientVisit
namespace Prisma {
  export type OutpatientVisitWhereInput = ApplicationTypes.Prisma.OutpatientVisitWhereInput
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface OutpatientVisitFilters {
  patientId?: string
  doctorId?: string
  status?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface CreateOutpatientVisitInput {
  patientId: string
  doctorId: string
  visitDate: Date
  visitType: string
  queueNumber: number
  checkInTime: Date
  chiefComplaint: string
  symptoms?: string[]
  diagnosis?: string
  prescription?: string
  notes?: string
  status?: string
  consultationStartTime?: Date
  consultationEndTime?: Date
  consultationFee?: number
  paymentMethod?: string
}

export interface UpdateOutpatientVisitInput {
  visitDate?: Date
  chiefComplaint?: string
  symptoms?: string[]
  diagnosis?: string
  prescription?: string
  notes?: string
  status?: string
}

export interface OutpatientVisitWithRelations extends OutpatientVisit {
  patient?: {
    id: string
    firstName: string
    lastName: string
    mrn: string | null
    dateOfBirth: Date | null
  }
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

export class TenantOutpatientVisitService {
  /**
   * Find many outpatient visits with filters and pagination
   */
  static async findMany(
    tenantId: string,
    filters: OutpatientVisitFilters = {}
  ): Promise<{ visits: OutpatientVisitWithRelations[]; total: number; page: number; pageSize: number }> {
    const { db } = await getTenantContext(tenantId)
    const { patientId, doctorId, status, search, page = 1, pageSize = 10 } = filters

    const where: Prisma.OutpatientVisitWhereInput = {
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
        { chiefComplaint: { contains: search, mode: "insensitive" } },
        { diagnosis: { contains: search, mode: "insensitive" } },
        { symptoms: { contains: search, mode: "insensitive" } },
      ]
    }

    const [visits, total] = await Promise.all([
      db.outpatientVisit.findMany({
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
        },
        orderBy: {
          visitDate: "desc",
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.outpatientVisit.count({ where }),
    ])

    return { visits, total, page, pageSize }
  }

  /**
   * Find a single outpatient visit by ID
   */
  static async findById(tenantId: string, id: string): Promise<OutpatientVisitWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    const visit = await db.outpatientVisit.findFirst({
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
      },
    })

    return visit
  }

  /**
   * Create a new outpatient visit
   */
  static async create(tenantId: string, data: CreateOutpatientVisitInput): Promise<OutpatientVisitWithRelations> {
    const { db } = await getTenantContext(tenantId)

    // Auto-generate queue number if not provided or is 0
    let queueNumber = data.queueNumber
    if (!queueNumber || queueNumber === 0) {
      // Get the highest queue number for today
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)

      const lastVisit = await db.outpatientVisit.findFirst({
        where: {
          tenantId,
          visitDate: {
            gte: today,
            lt: tomorrow,
          },
        },
        orderBy: {
          queueNumber: "desc",
        },
        select: {
          queueNumber: true,
        },
      })

      queueNumber = (lastVisit?.queueNumber || 0) + 1
    }

    const visit = await db.outpatientVisit.create({
      data: {
        tenantId,
        patientId: data.patientId,
        doctorId: data.doctorId,
        visitDate: data.visitDate,
        visitType: data.visitType,
        queueNumber,
        checkInTime: data.checkInTime,
        chiefComplaint: data.chiefComplaint,
        symptoms: data.symptoms || [],
        diagnosis: data.diagnosis || null,
        prescription: data.prescription || null,
        notes: data.notes || null,
        status: data.status || "scheduled",
        consultationStartTime: data.consultationStartTime || null,
        consultationEndTime: data.consultationEndTime || null,
        consultationFee: data.consultationFee || null,
        paymentMethod: data.paymentMethod || null,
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
      },
    })

    return visit
  }

  /**
   * Update an existing outpatient visit
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateOutpatientVisitInput
  ): Promise<OutpatientVisitWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    // Verify visit exists and belongs to tenant
    const existing = await db.outpatientVisit.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return null
    }

    const visit = await db.outpatientVisit.update({
      where: { id },
      data: {
        visitDate: data.visitDate,
        chiefComplaint: data.chiefComplaint,
        symptoms: data.symptoms,
        diagnosis: data.diagnosis,
        prescription: data.prescription,
        notes: data.notes,
        status: data.status,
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
      },
    })

    return visit
  }

  /**
   * Delete an outpatient visit
   */
  static async delete(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getTenantContext(tenantId)

    // Verify visit exists and belongs to tenant
    const existing = await db.outpatientVisit.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return false
    }

    await db.outpatientVisit.delete({
      where: { id },
    })

    return true
  }

  /**
   * Get outpatient visits for a specific patient
   */
  static async findByPatientId(tenantId: string, patientId: string): Promise<OutpatientVisitWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const visits = await db.outpatientVisit.findMany({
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
      },
      orderBy: {
        visitDate: "desc",
      },
    })

    return visits
  }
}
