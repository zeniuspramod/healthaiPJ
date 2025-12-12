import { getDbClientForTenant } from '@/lib/db-client'
import type { 
  MedicalRecord, 
  Appointment, 
  PrescriptionOrder, 
  LabOrder, 
  VitalSign,
  Patient 
} from '@/lib/types'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface PatientMedicalRecordsService {
  getMyRecords(patientId: string, tenantId: string): Promise<MedicalRecord[]>
  getMyAppointments(patientId: string, tenantId: string): Promise<Appointment[]>
  getMyPrescriptions(patientId: string, tenantId: string): Promise<PrescriptionOrder[]>
  getMyLabResults(patientId: string, tenantId: string): Promise<LabOrder[]>
  getMyVitalSigns(patientId: string, tenantId: string): Promise<VitalSign[]>
  getMyProfile(patientId: string, tenantId: string): Promise<Patient | null>
}

export interface MedicalRecordFilters {
  startDate?: Date
  endDate?: Date
  doctorId?: string
  limit?: number
  offset?: number
}

export interface AppointmentFilters {
  status?: string[]
  startDate?: Date
  endDate?: Date
  doctorId?: string
  type?: string
  limit?: number
  offset?: number
}

// ============================================
// SERVICE CLASS
// ============================================

export class PatientMedicalRecordsService {
  /**
   * Get patient's medical records
   * Returns only records belonging to the authenticated patient
   */
  static async getMyRecords(
    patientId: string, 
    tenantId: string,
    filters: MedicalRecordFilters = {}
  ): Promise<MedicalRecord[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      patientId,
      tenantId, // Always filter by tenant for security
    }

    // Apply date filters
    if (filters.startDate || filters.endDate) {
      whereClause.visitDate = {}
      if (filters.startDate) {
        whereClause.visitDate.gte = filters.startDate
      }
      if (filters.endDate) {
        whereClause.visitDate.lte = filters.endDate
      }
    }

    // Apply doctor filter
    if (filters.doctorId) {
      whereClause.doctorId = filters.doctorId
    }

    const records = await db.medicalRecord.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          }
        }
      },
      orderBy: {
        visitDate: 'desc'
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    })

    return records as MedicalRecord[]
  }

  /**
   * Get patient's appointments
   * Returns only appointments belonging to the authenticated patient
   */
  static async getMyAppointments(
    patientId: string, 
    tenantId: string,
    filters: AppointmentFilters = {}
  ): Promise<Appointment[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      patientId,
      tenantId, // Always filter by tenant for security
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      whereClause.status = {
        in: filters.status
      }
    }

    // Apply date filters
    if (filters.startDate || filters.endDate) {
      whereClause.appointmentDate = {}
      if (filters.startDate) {
        whereClause.appointmentDate.gte = filters.startDate
      }
      if (filters.endDate) {
        whereClause.appointmentDate.lte = filters.endDate
      }
    }

    // Apply doctor filter
    if (filters.doctorId) {
      whereClause.doctorId = filters.doctorId
    }

    // Apply type filter
    if (filters.type) {
      whereClause.type = filters.type
    }

    const appointments = await db.appointment.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          }
        },
        telehealthSession: true,
      },
      orderBy: {
        appointmentDate: 'desc'
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    })

    return appointments as Appointment[]
  }

  /**
   * Get patient's prescriptions
   * Returns only prescriptions belonging to the authenticated patient
   */
  static async getMyPrescriptions(
    patientId: string, 
    tenantId: string,
    filters: { status?: string[], limit?: number, offset?: number } = {}
  ): Promise<PrescriptionOrder[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      patientId,
      tenantId, // Always filter by tenant for security
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      whereClause.status = {
        in: filters.status
      }
    }

    const prescriptions = await db.prescriptionOrder.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          }
        }
      },
      orderBy: {
        prescribedDate: 'desc'
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    })

    return prescriptions as PrescriptionOrder[]
  }

  /**
   * Get patient's lab results
   * Returns only lab results belonging to the authenticated patient
   */
  static async getMyLabResults(
    patientId: string, 
    tenantId: string,
    filters: { status?: string[], limit?: number, offset?: number } = {}
  ): Promise<LabOrder[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      patientId,
      tenantId, // Always filter by tenant for security
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      whereClause.status = {
        in: filters.status
      }
    }

    const labOrders = await db.labOrder.findMany({
      where: whereClause,
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          }
        }
      },
      orderBy: {
        orderDate: 'desc'
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    })

    return labOrders as LabOrder[]
  }

  /**
   * Get patient's vital signs
   * Returns only vital signs belonging to the authenticated patient
   */
  static async getMyVitalSigns(
    patientId: string, 
    tenantId: string,
    filters: { 
      startDate?: Date, 
      endDate?: Date, 
      limit?: number, 
      offset?: number 
    } = {}
  ): Promise<VitalSign[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      patientId,
      tenantId, // Always filter by tenant for security
    }

    // Apply date filters
    if (filters.startDate || filters.endDate) {
      whereClause.recordedAt = {}
      if (filters.startDate) {
        whereClause.recordedAt.gte = filters.startDate
      }
      if (filters.endDate) {
        whereClause.recordedAt.lte = filters.endDate
      }
    }

    const vitalSigns = await db.vitalSign.findMany({
      where: whereClause,
      orderBy: {
        recordedAt: 'desc'
      },
      take: filters.limit || 100,
      skip: filters.offset || 0,
    })

    return vitalSigns as VitalSign[]
  }

  /**
   * Get patient's profile information
   * Returns only the patient's own profile data
   */
  static async getMyProfile(
    patientId: string, 
    tenantId: string
  ): Promise<Patient | null> {
    const db = await getDbClientForTenant(tenantId)
    
    const patient = await db.patient.findUnique({
      where: {
        id: patientId,
        tenantId, // Always filter by tenant for security
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            avatar: true,
            isActive: true,
          }
        },
        conditions: true,
        insurancePolicies: true,
        lifestyle: true,
        socialDeterminants: true,
      }
    })

    return patient as Patient | null
  }

  /**
   * Get upcoming appointments for patient
   * Returns appointments scheduled for the future
   */
  static async getUpcomingAppointments(
    patientId: string, 
    tenantId: string,
    limit: number = 10
  ): Promise<Appointment[]> {
    const now = new Date()
    
    return this.getMyAppointments(patientId, tenantId, {
      startDate: now,
      status: ['scheduled', 'confirmed'],
      limit,
      offset: 0,
    })
  }

  /**
   * Get recent medical records for patient
   * Returns the most recent medical records
   */
  static async getRecentRecords(
    patientId: string, 
    tenantId: string,
    limit: number = 5
  ): Promise<MedicalRecord[]> {
    return this.getMyRecords(patientId, tenantId, {
      limit,
      offset: 0,
    })
  }

  /**
   * Get active prescriptions for patient
   * Returns prescriptions that are currently active
   */
  static async getActivePrescriptions(
    patientId: string, 
    tenantId: string
  ): Promise<PrescriptionOrder[]> {
    return this.getMyPrescriptions(patientId, tenantId, {
      status: ['pending', 'dispensed', 'partially-dispensed'],
      limit: 50,
      offset: 0,
    })
  }

  /**
   * Get recent lab results for patient
   * Returns the most recent lab results
   */
  static async getRecentLabResults(
    patientId: string, 
    tenantId: string,
    limit: number = 10
  ): Promise<LabOrder[]> {
    return this.getMyLabResults(patientId, tenantId, {
      status: ['completed'],
      limit,
      offset: 0,
    })
  }

  /**
   * Get latest vital signs for patient
   * Returns the most recent vital signs
   */
  static async getLatestVitalSigns(
    patientId: string, 
    tenantId: string,
    limit: number = 10
  ): Promise<VitalSign[]> {
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    return this.getMyVitalSigns(patientId, tenantId, {
      startDate: thirtyDaysAgo,
      limit,
      offset: 0,
    })
  }

  /**
   * Search medical records by keyword
   * Searches in diagnosis, symptoms, and notes
   */
  static async searchMyRecords(
    patientId: string, 
    tenantId: string,
    searchTerm: string,
    limit: number = 20
  ): Promise<MedicalRecord[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const records = await db.medicalRecord.findMany({
      where: {
        patientId,
        tenantId,
        OR: [
          {
            diagnosis: {
              contains: searchTerm,
              mode: 'insensitive'
            }
          },
          {
            symptoms: {
              contains: searchTerm,
              mode: 'insensitive'
            }
          },
          {
            notes: {
              contains: searchTerm,
              mode: 'insensitive'
            }
          },
          {
            chiefComplaint: {
              contains: searchTerm,
              mode: 'insensitive'
            }
          }
        ]
      },
      include: {
        doctor: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            role: true,
          }
        }
      },
      orderBy: {
        visitDate: 'desc'
      },
      take: limit,
    })

    return records as MedicalRecord[]
  }
}