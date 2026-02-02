/**
 * Tenant Patient Service
 *
 * Purpose: Manage patient records with tenant isolation (Tenant Portal Specific)
 *
 * Responsibilities:
 * - CRUD operations for patients
 * - Patient search and filtering
 * - MRN generation and validation
 * - Nested relations management (conditions, insurance, consents, documents)
 *
 * Business Rules:
 * - MRN must be unique across tenant
 * - All operations must be tenant-isolated
 * - Nested relations created in transactions
 *
 * NOTE: This is the tenant portal-specific service. For shared services, see packages/services/src/patient-service.ts
 */

import { getTenantContext } from "@healthai/database"
import { generateMRN, isMRNUnique, isValidMRNFormat } from "@healthai/services"

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Input types for patient service methods
 * Based on Prisma Patient schema
 */
export interface CreatePatientInput {
  // Medical Record Number (optional - auto-generated if not provided)
  mrn?: string

  // Personal Information
  firstName: string
  lastName: string
  dateOfBirth: Date | string
  gender: string
  email: string
  phone: string
  address: string
  city?: string
  state?: string
  zipCode?: string
  country?: string

  // Emergency Contact
  emergencyContactName: string
  emergencyContactRelationship: string
  emergencyContactPhone: string

  // Medical & Insurance
  bloodType?: string
  allergies?: string[]
  familyHistory?: any
  insuranceProvider?: string
  insurancePolicyNumber?: string
  insuranceGroupNumber?: string

  // Next-Gen Profile Fields
  primaryLanguage?: string
  photoUrl?: string
  advanceDirectives?: string
  preferredCommunicationMethod?: string
  communicationChannel?: string

  // Indian Healthcare Standards
  abhaId?: string
  abhaAddress?: string

  // Nested relations
  conditions?: Array<{
    name: string
    code?: string
    status: string
    diagnosedDate?: Date | string
    notes?: string
  }>

  insurancePolicies?: Array<{
    provider: string
    policyNumber: string
    groupNumber?: string
    planName?: string
    coverageType?: string
    startDate?: Date | string
    endDate?: Date | string
    isPrimary?: boolean
    status?: string
  }>

  consents?: Array<{
    type: string
    title: string
    description?: string
    status?: string
    grantedDate?: Date | string
  }>

  documents?: Array<{
    title: string
    type: string
    fileUrl: string
    fileType: string
    size: number
    description?: string
  }>

  // Additional nested relations
  lifestyle?: {
    dietaryHabits?: string
    exerciseFrequency?: string
    sleepDuration?: string
    smokingStatus?: string
    alcoholConsumption?: string
    stressLevel?: string
  }

  socialDeterminants?: {
    housingStatus?: string
    financialStability?: string
    transportationAccess?: string
    foodSecurity?: string
    socialSupport?: string
    educationLevel?: string
  }

  mentalHealthAssessments?: Array<{
    assessmentDate: Date | string
    type: string
    score: number
    interpretation?: string
    notes?: string
  }>

  careGaps?: Array<{
    title: string
    description?: string
    status: string
    dueDate?: Date | string
  }>

  journeyStages?: Array<{
    stage: string
    status: string
    startDate: Date | string
    endDate?: Date | string
    description?: string
  }>

  symptomLogs?: Array<{
    symptom: string
    severity: number
    onset: Date | string
    duration?: string
    triggers?: string
    notes?: string
  }>

  reminders?: Array<{
    title: string
    type: string
    dueDate: Date | string
    status: string
  }>
}

export interface UpdatePatientInput {
  firstName?: string
  lastName?: string
  dateOfBirth?: Date | string
  gender?: string
  email?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  emergencyContactName?: string
  emergencyContactRelationship?: string
  emergencyContactPhone?: string
  bloodType?: string
  allergies?: string[]
  familyHistory?: any
  insuranceProvider?: string
  insurancePolicyNumber?: string
  insuranceGroupNumber?: string
  primaryLanguage?: string
  photoUrl?: string
  advanceDirectives?: string
  preferredCommunicationMethod?: string
  communicationChannel?: string
  abhaId?: string
  abhaAddress?: string
}

export interface PatientFilters {
  search?: string
  gender?: string
  bloodType?: string
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: "asc" | "desc"
}

export interface PatientListResult {
  patients: any[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ============================================================================
// SECTION 2: SERVICE CLASS
// ============================================================================

/**
 * TenantPatientService
 *
 * Handles all patient-related operations with tenant isolation (Tenant Portal Specific)
 */
export class TenantPatientService {
  // ==========================================================================
  // CREATE OPERATIONS
  // ==========================================================================

  /**
   * Create a new patient with nested relations
   *
   * @param tenantId - Tenant identifier
   * @param data - Patient data
   * @param tenantName - Tenant name for MRN generation
   * @returns Created patient
   *
   * Business Logic:
   * - Auto-generates MRN if not provided
   * - Validates MRN format and uniqueness
   * - Creates nested relations in transaction
   *
   * Validations:
   * - MRN format must be XXX-NNNNNN
   * - MRN must be unique within tenant
   * - Required fields must be present
   */
  static async create(tenantId: string, data: CreatePatientInput, tenantName: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // 1. MRN Generation/Validation
    let mrn = data.mrn
    if (mrn) {
      if (!isValidMRNFormat(mrn)) {
        throw new Error("Invalid MRN format. Expected: XXX-NNNNNN")
      }
      if (!(await isMRNUnique(db, mrn))) {
        throw new Error("MRN already exists")
      }
    } else {
      mrn = await generateMRN(db, tenantId, tenantName)
      let attempts = 0
      while (!(await isMRNUnique(db, mrn)) && attempts < 5) {
        mrn = await generateMRN(db, tenantId, tenantName)
        attempts++
      }
      if (attempts >= 5) {
        throw new Error("Failed to generate unique MRN after 5 attempts")
      }
    }

    // 2. Destructure nested relations
    const {
      conditions,
      insurancePolicies,
      consents,
      documents,
      lifestyle,
      socialDeterminants,
      mentalHealthAssessments,
      careGaps,
      journeyStages,
      symptomLogs,
      reminders,
      familyHistory,
      ...patientData
    } = data

    // 3. Create patient with nested relations in transaction
    return db.$transaction(async (tx) => {
      const patient = await tx.patient.create({
        data: {
          ...patientData,
          mrn,
          tenantId,
          dateOfBirth: new Date(patientData.dateOfBirth),
          familyHistory: familyHistory ? JSON.stringify(familyHistory) : undefined,

          // Nested creates for related entities
          conditions: conditions?.length
            ? {
                create: conditions.map((c) => ({
                  ...c,
                  tenantId,
                  diagnosedDate: c.diagnosedDate ? new Date(c.diagnosedDate) : undefined,
                })),
              }
            : undefined,

          insurancePolicies: insurancePolicies?.length
            ? {
                create: insurancePolicies.map((i) => ({
                  ...i,
                  tenantId,
                  startDate: i.startDate ? new Date(i.startDate) : undefined,
                  endDate: i.endDate ? new Date(i.endDate) : undefined,
                  status: i.status || "active",
                })),
              }
            : undefined,

          consents: consents?.length
            ? {
                create: consents.map((c) => ({
                  ...c,
                  tenantId,
                  status: c.status || "granted",
                  grantedDate: c.grantedDate ? new Date(c.grantedDate) : new Date(),
                })),
              }
            : undefined,

          documents: documents?.length
            ? {
                create: documents.map((d) => ({
                  ...d,
                  tenantId,
                })),
              }
            : undefined,

          lifestyle: lifestyle ? { create: lifestyle } : undefined,

          socialDeterminants: socialDeterminants ? { create: socialDeterminants } : undefined,

          mentalHealthAssessments: mentalHealthAssessments?.length
            ? {
                create: mentalHealthAssessments.map((m) => ({
                  ...m,
                  assessmentDate: new Date(m.assessmentDate),
                })),
              }
            : undefined,

          careGaps: careGaps?.length
            ? {
                create: careGaps.map((c) => ({
                  ...c,
                  dueDate: c.dueDate ? new Date(c.dueDate) : undefined,
                })),
              }
            : undefined,

          journeyStages: journeyStages?.length
            ? {
                create: journeyStages.map((j) => ({
                  ...j,
                  startDate: new Date(j.startDate),
                  endDate: j.endDate ? new Date(j.endDate) : undefined,
                })),
              }
            : undefined,

          symptomLogs: symptomLogs?.length
            ? {
                create: symptomLogs.map((s) => ({
                  ...s,
                  tenantId,
                  onset: new Date(s.onset),
                })),
              }
            : undefined,

          reminders: reminders?.length
            ? {
                create: reminders.map((r) => ({
                  ...r,
                  dueDate: new Date(r.dueDate),
                })),
              }
            : undefined,
        },
      })

      return patient
    })
  }

  // ==========================================================================
  // READ OPERATIONS
  // ==========================================================================

  /**
   * Find patient by ID
   *
   * @param tenantId - Tenant identifier
   * @param id - Patient ID
   * @returns Patient or null
   */
  static async findById(tenantId: string, id: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const patient = await db.patient.findUnique({
      where: { id, tenantId },
    })

    return patient
  }

  /**
   * Find patient by MRN
   *
   * @param tenantId - Tenant identifier
   * @param mrn - Medical Record Number
   * @returns Patient or null
   */
  static async findByMRN(tenantId: string, mrn: string): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const patient = await db.patient.findFirst({
      where: { mrn, tenantId },
    })

    return patient
  }

  /**
   * Find multiple patients with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Paginated patient list
   */
  static async findMany(tenantId: string, filters: PatientFilters = {}): Promise<PatientListResult> {
    const { db } = await getTenantContext(tenantId)

    const { search, gender, bloodType, page = 1, limit = 20, sortBy, sortOrder = "asc" } = filters

    // Build where clause
    const where: any = { tenantId }

    // Apply search filter
    if (search) {
      where.OR = [
        { firstName: { contains: search, mode: "insensitive" } },
        { lastName: { contains: search, mode: "insensitive" } },
        { mrn: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ]
    }

    // Apply gender filter
    if (gender) {
      where.gender = gender
    }

    // Apply blood type filter
    if (bloodType) {
      where.bloodType = bloodType
    }

    // Build orderBy clause
    let orderBy: any = { createdAt: "desc" } // Default sort

    if (sortBy) {
      // Map frontend sort fields to database fields
      const sortFieldMap: Record<string, string> = {
        name: "firstName",
        firstName: "firstName",
        lastName: "lastName",
        mrn: "mrn",
        age: "dateOfBirth",
        dateOfBirth: "dateOfBirth",
        createdAt: "createdAt",
      }

      const dbField = sortFieldMap[sortBy] || sortBy

      // For age sorting, reverse the order (older DOB = older age)
      if (sortBy === "age" || sortBy === "dateOfBirth") {
        orderBy = { [dbField]: sortOrder === "asc" ? "desc" : "asc" }
      } else {
        orderBy = { [dbField]: sortOrder }
      }
    }

    // Execute queries in parallel
    const [total, patients] = await Promise.all([
      db.patient.count({ where }),
      db.patient.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy,
      }),
    ])

    return {
      patients,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  /**
   * Find patient with relations
   *
   * @param tenantId - Tenant identifier
   * @param id - Patient ID
   * @param options - Include options
   * @returns Patient with relations or null
   */
  static async findByIdWithRelations(
    tenantId: string,
    id: string,
    options: {
      includeConditions?: boolean
      includeInsurance?: boolean
      includeConsents?: boolean
      includeDocuments?: boolean
      includeAppointments?: boolean
      includeMedicalRecords?: boolean
      includeTreatmentPlans?: boolean
      includeSurgeries?: boolean
      includeAdmissions?: boolean
      includeOutpatientVisits?: boolean
      includeInvoices?: boolean
      includePrescriptions?: boolean
      includeLabOrders?: boolean
      includeSymptomLogs?: boolean
      includeSurveyResponses?: boolean
      includeLifestyle?: boolean
      includeSocialDeterminants?: boolean
      includeMentalHealthAssessments?: boolean
      includeCareGaps?: boolean
      includeJourneyStages?: boolean
      includeReminders?: boolean
      includeVitalSigns?: boolean
      includeAIInsights?: boolean
    } = {}
  ): Promise<any | null> {
    const { db } = await getTenantContext(tenantId)

    const include: any = {}

    if (options.includeConditions) {
      include.conditions = {
        where: { status: "active" },
      }
    }

    if (options.includeInsurance) {
      include.insurancePolicies = {
        where: { status: "active" },
      }
    }

    if (options.includeConsents) {
      include.consents = {
        orderBy: { grantedDate: "desc" },
      }
    }

    if (options.includeDocuments) {
      include.documents = {
        orderBy: { uploadDate: "desc" },
      }
    }

    if (options.includeAppointments) {
      include.appointments = {
        take: 10,
        orderBy: { appointmentDate: "desc" },
        include: {
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phone: true,
            },
          },
        },
      }
    }

    if (options.includeMedicalRecords) {
      include.medicalRecords = {
        take: 20,
        orderBy: { visitDate: "desc" },
        include: {
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }
    }

    if (options.includeTreatmentPlans) {
      include.treatmentPlans = {
        orderBy: { startDate: "desc" },
        include: {
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      }
    }

    if (options.includeSurgeries) {
      include.surgeries = {
        orderBy: { scheduledDate: "desc" },
        include: {
          surgeon: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          operationTheater: {
            select: {
              id: true,
              name: true,
              location: true,
            },
          },
        },
      }
    }

    if (options.includeAdmissions) {
      include.admissions = {
        orderBy: { admissionDate: "desc" },
        include: {
          bedAssignments: {
            include: {
              bed: {
                include: {
                  ward: true,
                },
              },
            },
          },
        },
      }
    }

    if (options.includeOutpatientVisits) {
      include.outpatientVisits = {
        orderBy: { visitDate: "desc" },
        take: 20,
      }
    }

    if (options.includeInvoices) {
      include.invoices = {
        take: 5,
        orderBy: { invoiceDate: "desc" },
      }
    }

    if (options.includePrescriptions) {
      include.prescriptionOrders = {
        take: 10,
        orderBy: { prescribedDate: "desc" },
      }
    }

    if (options.includeLabOrders) {
      include.labOrders = {
        take: 10,
        orderBy: { orderDate: "desc" },
      }
    }

    if (options.includeSymptomLogs) {
      include.symptomLogs = {
        take: 20,
        orderBy: { onset: "desc" },
      }
    }

    if (options.includeSurveyResponses) {
      include.surveyResponses = {
        take: 5,
        orderBy: { submittedAt: "desc" },
      }
    }

    if (options.includeLifestyle) {
      include.lifestyle = true
    }

    if (options.includeSocialDeterminants) {
      include.socialDeterminants = true
    }

    if (options.includeMentalHealthAssessments) {
      include.mentalHealthAssessments = {
        take: 5,
        orderBy: { assessmentDate: "desc" },
      }
    }

    if (options.includeCareGaps) {
      include.careGaps = {
        where: { status: "open" },
      }
    }

    if (options.includeJourneyStages) {
      include.journeyStages = {
        orderBy: { startDate: "desc" },
      }
    }

    if (options.includeReminders) {
      include.reminders = {
        where: { status: "pending" },
      }
    }

    if (options.includeVitalSigns) {
      include.vitalSigns = {
        orderBy: { recordedAt: "desc" },
        take: 20,
      }
    }

    if (options.includeAIInsights) {
      include.aiInsights = {
        take: 5,
        orderBy: { generatedAt: "desc" },
      }
    }

    const patient = await db.patient.findUnique({
      where: { id, tenantId },
      include,
    })

    return patient
  }

  // ==========================================================================
  // UPDATE OPERATIONS
  // ==========================================================================

  /**
   * Update patient
   *
   * @param tenantId - Tenant identifier
   * @param id - Patient ID
   * @param data - Update data
   * @returns Updated patient
   */
  static async update(tenantId: string, id: string, data: UpdatePatientInput): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify patient exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Patient not found")
    }

    // Prepare update data
    const updateData: any = { ...data }

    // Convert date strings to Date objects
    if (data.dateOfBirth) {
      updateData.dateOfBirth = new Date(data.dateOfBirth)
    }

    // Convert familyHistory to JSON if provided
    if (data.familyHistory) {
      updateData.familyHistory = JSON.stringify(data.familyHistory)
    }

    // Update patient
    const updated = await db.patient.update({
      where: { id, tenantId },
      data: updateData,
    })

    return updated
  }

  // ==========================================================================
  // DELETE OPERATIONS
  // ==========================================================================

  /**
   * Delete patient (soft delete - not implemented in schema)
   * For now, this is a hard delete
   *
   * @param tenantId - Tenant identifier
   * @param id - Patient ID
   * @returns Deleted patient
   */
  static async delete(tenantId: string, id: string): Promise<any> {
    const { db } = await getTenantContext(tenantId)

    // Verify patient exists
    const existing = await this.findById(tenantId, id)
    if (!existing) {
      throw new Error("Patient not found")
    }

    // Hard delete (cascade will delete related records)
    const deleted = await db.patient.delete({
      where: { id, tenantId },
    })

    return deleted
  }

  // ==========================================================================
  // BUSINESS LOGIC METHODS
  // ==========================================================================

  /**
   * Search patients by name or MRN
   *
   * @param tenantId - Tenant identifier
   * @param query - Search query
   * @param limit - Maximum results
   * @returns Array of patients
   */
  static async search(tenantId: string, query: string, limit: number = 10): Promise<any[]> {
    const { db } = await getTenantContext(tenantId)

    const patients = await db.patient.findMany({
      where: {
        tenantId,
        OR: [
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { mrn: { contains: query, mode: "insensitive" } },
        ],
      },
      take: limit,
      orderBy: { lastName: "asc" },
    })

    return patients
  }

  /**
   * Get patient statistics
   *
   * @param tenantId - Tenant identifier
   * @returns Patient statistics
   */
  static async getStatistics(tenantId: string): Promise<{
    total: number
    byGender: Record<string, number>
    byBloodType: Record<string, number>
  }> {
    const { db } = await getTenantContext(tenantId)

    const [total, byGender, byBloodType] = await Promise.all([
      db.patient.count({ where: { tenantId } }),
      db.patient.groupBy({
        by: ["gender"],
        where: { tenantId },
        _count: true,
      }),
      db.patient.groupBy({
        by: ["bloodType"],
        where: { tenantId, bloodType: { not: null } },
        _count: true,
      }),
    ])

    return {
      total,
      byGender: Object.fromEntries(byGender.map((g) => [g.gender || "unknown", g._count])),
      byBloodType: Object.fromEntries(byBloodType.map((b) => [b.bloodType || "unknown", b._count])),
    }
  }
}
