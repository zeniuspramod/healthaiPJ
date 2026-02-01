/**
 * Tenant Medical Record Service
 *
 * Service layer for medical record operations in the tenant portal.
 * Handles all database operations for medical records with tenant isolation.
 *
 * @module TenantMedicalRecordService
 */

import { getTenantContext } from "@healthai/database"
import type { ApplicationTypes } from "@healthai/database"

type MedicalRecord = ApplicationTypes.MedicalRecord
namespace Prisma {
  export type MedicalRecordWhereInput = ApplicationTypes.Prisma.MedicalRecordWhereInput
}

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface MedicalRecordFilters {
  patientId?: string
  doctorId?: string
  search?: string
  page?: number
  pageSize?: number
}

export interface CreateMedicalRecordInput {
  patientId: string
  doctorId: string
  visitDate: Date
  chiefComplaint: string
  symptoms?: string
  diagnosis: string
  prescription?: string
  notes: string
}

export interface UpdateMedicalRecordInput {
  visitDate?: Date
  chiefComplaint?: string
  symptoms?: string
  diagnosis?: string
  prescription?: string
  notes?: string
}

export interface MedicalRecordWithRelations extends MedicalRecord {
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

export class TenantMedicalRecordService {
  /**
   * Find many medical records with filters and pagination
   */
  static async findMany(
    tenantId: string,
    filters: MedicalRecordFilters = {}
  ): Promise<{ records: MedicalRecordWithRelations[]; total: number; page: number; pageSize: number }> {
    const { db } = await getTenantContext(tenantId)
    const { patientId, doctorId, search, page = 1, pageSize = 10 } = filters

    const where: Prisma.MedicalRecordWhereInput = {
      tenantId,
    }

    if (patientId) {
      where.patientId = patientId
    }

    if (doctorId) {
      where.doctorId = doctorId
    }

    if (search) {
      where.OR = [
        { chiefComplaint: { contains: search, mode: "insensitive" } },
        { diagnosis: { contains: search, mode: "insensitive" } },
        { symptoms: { contains: search, mode: "insensitive" } },
        { notes: { contains: search, mode: "insensitive" } },
      ]
    }

    const [records, total] = await Promise.all([
      db.medicalRecord.findMany({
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
          visitDate: "desc",
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.medicalRecord.count({ where }),
    ])

    return { records, total, page, pageSize }
  }

  /**
   * Find a single medical record by ID
   */
  static async findById(tenantId: string, id: string): Promise<MedicalRecordWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    const record = await db.medicalRecord.findFirst({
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

    return record
  }

  /**
   * Create a new medical record
   */
  static async create(tenantId: string, data: CreateMedicalRecordInput): Promise<MedicalRecordWithRelations> {
    const { db } = await getTenantContext(tenantId)

    const record = await db.medicalRecord.create({
      data: {
        tenantId,
        patientId: data.patientId,
        doctorId: data.doctorId,
        visitDate: data.visitDate,
        chiefComplaint: data.chiefComplaint,
        symptoms: data.symptoms || "",
        diagnosis: data.diagnosis,
        prescription: data.prescription || "",
        notes: data.notes,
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

    return record
  }

  /**
   * Update an existing medical record
   */
  static async update(
    tenantId: string,
    id: string,
    data: UpdateMedicalRecordInput
  ): Promise<MedicalRecordWithRelations | null> {
    const { db } = await getTenantContext(tenantId)

    // Verify record exists and belongs to tenant
    const existing = await db.medicalRecord.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return null
    }

    const record = await db.medicalRecord.update({
      where: { id },
      data: {
        visitDate: data.visitDate,
        chiefComplaint: data.chiefComplaint,
        symptoms: data.symptoms,
        diagnosis: data.diagnosis,
        prescription: data.prescription,
        notes: data.notes,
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

    return record
  }

  /**
   * Delete a medical record
   */
  static async delete(tenantId: string, id: string): Promise<boolean> {
    const { db } = await getTenantContext(tenantId)

    // Verify record exists and belongs to tenant
    const existing = await db.medicalRecord.findFirst({
      where: { id, tenantId },
    })

    if (!existing) {
      return false
    }

    await db.medicalRecord.delete({
      where: { id },
    })

    return true
  }

  /**
   * Get medical records for a specific patient
   */
  static async findByPatientId(tenantId: string, patientId: string): Promise<MedicalRecordWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const records = await db.medicalRecord.findMany({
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
        visitDate: "desc",
      },
    })

    return records
  }

  /**
   * Get medical records for a specific doctor
   */
  static async findByDoctorId(tenantId: string, doctorId: string): Promise<MedicalRecordWithRelations[]> {
    const { db } = await getTenantContext(tenantId)

    const records = await db.medicalRecord.findMany({
      where: {
        tenantId,
        doctorId,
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
        visitDate: "desc",
      },
    })

    return records
  }
}
