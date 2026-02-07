/**
 * Patient Repository
 * Location: apps/hospital/services/patients/patient.repository.ts
 *
 * Data access layer for Patient domain.
 * CRUD only — no business logic. Tenant isolation enforced on all queries.
 *
 * @module PatientRepository
 */

import { getHospitalTenantContext } from "@healthai/database";
import type {
  UpdatePatientRequest,
  QueryPatientParams,
} from "./patient.contract";
import { databaseError } from "./patient.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Default page size for paginated queries */
const DEFAULT_PAGE_SIZE = 20;

/** Default page number */
const DEFAULT_PAGE = 1;

/** Status value used for soft-deleted records */
const INACTIVE_STATUS = "INACTIVE";

/** Maps contract gender values (lowercase) to Prisma Gender enum (uppercase) */
const GENDER_TO_PRISMA: Record<string, string> = {
  male: "MALE",
  female: "FEMALE",
  other: "OTHER",
};

// =============================================================================
// TYPES
// =============================================================================

/** Patient record as returned from the database */
export interface PatientRecord {
  id: string;
  tenantId: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  dateOfBirth: Date;
  gender: string;
  bloodGroup: string | null;
  maritalStatus: string | null;
  phone: string;
  alternatePhone: string | null;
  email: string | null;
  whatsappNumber: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  aadhaarEncrypted: string | null;
  aadhaarIndex: string | null;
  aadhaarMasked: string | null;
  abhaId: string | null;
  abhaAddress: string | null;
  abhaLinked: boolean;
  allowWhatsApp: boolean;
  allowSMS: boolean;
  allowEmail: boolean;
  primaryLanguage: string;
  allergies: string | null;
  chronicConditions: string | null;
  currentMedications: string | null;
  patientType: string;
  status: string;
  registrationNumber: string | null;
  registrationDate: Date;
  familyId: string | null;
  photoUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Paginated result wrapper */
interface PaginatedResult<T> {
  data: T[];
  total: number;
}

/** Prisma-compatible where clause */
type WhereClause = Record<string, unknown>;

/** Create data shape: contract fields minus aadhaarNumber/registrationMode, plus encryption fields */
export interface CreatePatientData {
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: Date;
  gender: string;
  bloodGroup?: string;
  maritalStatus?: string;
  phone: string;
  alternatePhone?: string;
  email?: string;
  whatsappNumber?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  allowWhatsApp?: boolean;
  allowSMS?: boolean;
  allowEmail?: boolean;
  primaryLanguage?: string;
  allergies?: string;
  chronicConditions?: string;
  currentMedications?: string;
  patientType?: string;
  abhaId?: string;
  abhaAddress?: string;
  aadhaarEncrypted?: string;
  aadhaarIndex?: string;
  aadhaarMasked?: string;
  registrationNumber?: string;
}

/** Update data shape: contract fields minus aadhaarNumber, plus encryption fields */
export type UpdatePatientData = Omit<UpdatePatientRequest, "aadhaarNumber"> & {
  aadhaarEncrypted?: string;
  aadhaarIndex?: string;
  aadhaarMasked?: string;
};

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Maps contract gender value to Prisma Gender enum
 *
 * @param gender - Lowercase gender from contract ('male', 'female', 'other')
 * @returns Uppercase Prisma Gender enum value ('MALE', 'FEMALE', 'OTHER')
 */
function toPrismaGender(gender: string | undefined): string | undefined {
  if (!gender) return undefined;
  return GENDER_TO_PRISMA[gender] ?? gender;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Patient Repository — Data access layer for patient operations
 *
 * CRUD only, no business logic. Tenant isolation enforced on all queries.
 *
 * @class PatientRepository
 */
export class PatientRepository {
  // ---------------------------------------------------------------------------
  // CREATE
  // ---------------------------------------------------------------------------

  /**
   * Creates a new patient record
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Patient creation data (validated by contract, with encryption fields)
   * @returns Created patient record
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const patient = await PatientRepository.create('tenant_1', {
   *   firstName: 'Rahul', lastName: 'Sharma', phone: '9876543210', ...
   * })
   * ```
   */
  static async create(
    tenantId: string,
    data: CreatePatientData,
  ): Promise<PatientRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.patient.create({
        data: {
          tenantId,
          ...data,
          gender: toPrismaGender(data.gender) as "MALE" | "FEMALE" | "OTHER",
        },
      });
    } catch (error) {
      throw databaseError("create");
    }
  }

  // ---------------------------------------------------------------------------
  // READ — Single Record Lookups
  // ---------------------------------------------------------------------------

  /**
   * Finds a patient by ID within a tenant
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Unique patient identifier
   * @returns Patient record or null if not found
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const patient = await PatientRepository.findById('tenant_1', 'patient_abc')
   * ```
   */
  static async findById(
    tenantId: string,
    patientId: string,
  ): Promise<PatientRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return await db.patient.findFirst({ where: { id: patientId, tenantId } });
    } catch (error) {
      throw databaseError("findById");
    }
  }

  /**
   * Finds patients by phone number within a tenant (exact match)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param phone - Indian mobile number (exact match)
   * @returns Array of matching patient records
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const patients = await PatientRepository.findByPhone('tenant_1', '9876543210')
   * ```
   */
  static async findByPhone(
    tenantId: string,
    phone: string,
  ): Promise<PatientRecord[]> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return await db.patient.findMany({ where: { tenantId, phone } });
    } catch (error) {
      throw databaseError("findByPhone");
    }
  }

  /**
   * Finds a patient by Aadhaar blind index (encrypted search)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param blindIndex - Pre-computed blind index for Aadhaar lookup
   * @returns Patient record or null if not found
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const patient = await PatientRepository.findByAadhaarIndex('tenant_1', 'idx_abc')
   * ```
   */
  static async findByAadhaarIndex(
    tenantId: string,
    blindIndex: string,
  ): Promise<PatientRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return await db.patient.findFirst({
        where: { tenantId, aadhaarIndex: blindIndex },
      });
    } catch (error) {
      throw databaseError("findByAadhaarIndex");
    }
  }

  /**
   * Finds a patient by registration number within a tenant (exact match)
   *
   * @param tenantId - Tenant identifier for isolation
   * @param regNumber - Hospital-specific registration number
   * @returns Patient record or null if not found
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const patient = await PatientRepository.findByRegistrationNumber('t1', 'REG-001')
   * ```
   */
  static async findByRegistrationNumber(
    tenantId: string,
    regNumber: string,
  ): Promise<PatientRecord | null> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return await db.patient.findFirst({
        where: { tenantId, registrationNumber: regNumber },
      });
    } catch (error) {
      throw databaseError("findByRegistrationNumber");
    }
  }

  // ---------------------------------------------------------------------------
  // READ — Search with Pagination
  // ---------------------------------------------------------------------------

  /**
   * Searches patients with pagination, sorting, and filtering
   *
   * Supports fuzzy name matching, exact phone/registration number match,
   * patient type and status filtering.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param params - Query parameters (search, filters, pagination, sorting)
   * @returns Paginated result with data array and total count
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const result = await PatientRepository.search('tenant_1', {
   *   search: 'Rahul', page: 1, pageSize: 20, sortBy: 'createdAt', sortOrder: 'desc'
   * })
   * ```
   */
  static async search(
    tenantId: string,
    params: QueryPatientParams,
  ): Promise<PaginatedResult<PatientRecord>> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const page = params.page ?? DEFAULT_PAGE;
      const pageSize = params.pageSize ?? DEFAULT_PAGE_SIZE;
      const where = PatientRepository.buildSearchWhereClause(tenantId, params);

      const [data, total] = await Promise.all([
        db.patient.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: {
            [params.sortBy ?? "createdAt"]: params.sortOrder ?? "desc",
          },
        }),
        db.patient.count({ where }),
      ]);

      return { data, total };
    } catch (error) {
      throw databaseError("search");
    }
  }

  // ---------------------------------------------------------------------------
  // UPDATE
  // ---------------------------------------------------------------------------

  /**
   * Updates a patient record within a tenant
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Unique patient identifier
   * @param data - Partial patient data to update (with optional encryption fields)
   * @returns Updated patient record
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const updated = await PatientRepository.update('tenant_1', 'patient_abc', {
   *   phone: '9876543211'
   * })
   * ```
   */
  static async update(
    tenantId: string,
    patientId: string,
    data: UpdatePatientData,
  ): Promise<PatientRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      const { gender, ...rest } = data;

      return await db.patient.update({
        where: { id: patientId, tenantId },
        data: {
          ...rest,
          ...(gender && {
            gender: toPrismaGender(gender) as "MALE" | "FEMALE" | "OTHER",
          }),
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      throw databaseError("update");
    }
  }

  // ---------------------------------------------------------------------------
  // SOFT DELETE
  // ---------------------------------------------------------------------------

  /**
   * Soft-deletes a patient by setting status to INACTIVE
   *
   * @param tenantId - Tenant identifier for isolation
   * @param patientId - Unique patient identifier
   * @returns Updated patient record with INACTIVE status
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const deleted = await PatientRepository.softDelete('tenant_1', 'patient_abc')
   * ```
   */
  static async softDelete(
    tenantId: string,
    patientId: string,
  ): Promise<PatientRecord> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);

      return await db.patient.update({
        where: { id: patientId, tenantId },
        data: { status: INACTIVE_STATUS, updatedAt: new Date() },
      });
    } catch (error) {
      throw databaseError("softDelete");
    }
  }

  // ---------------------------------------------------------------------------
  // COUNT
  // ---------------------------------------------------------------------------

  /**
   * Counts patient records matching optional filter criteria
   *
   * @param tenantId - Tenant identifier for isolation
   * @param where - Optional additional filter conditions
   * @returns Number of matching patient records
   * @throws {PatientError} If database operation fails
   *
   * @example
   * ```typescript
   * const total = await PatientRepository.count('tenant_1')
   * const active = await PatientRepository.count('tenant_1', { status: 'ACTIVE' })
   * ```
   */
  static async count(
    tenantId: string,
    where?: Record<string, unknown>,
  ): Promise<number> {
    try {
      const { db } = await getHospitalTenantContext(tenantId);
      return await db.patient.count({ where: { tenantId, ...where } });
    } catch (error) {
      throw databaseError("count");
    }
  }

  // ---------------------------------------------------------------------------
  // PRIVATE HELPERS
  // ---------------------------------------------------------------------------

  /**
   * Builds a Prisma where clause from search/filter parameters
   *
   * @param tenantId - Tenant identifier for isolation
   * @param params - Query parameters to convert into where clause
   * @returns Prisma-compatible where clause object
   */
  private static buildSearchWhereClause(
    tenantId: string,
    params: QueryPatientParams,
  ): WhereClause {
    const where: WhereClause = { tenantId };
    const andConditions: WhereClause[] = [];

    if (params.status) where.status = params.status;
    if (params.patientType) where.patientType = params.patientType;
    if (params.phone) where.phone = params.phone;
    if (params.registrationNumber)
      where.registrationNumber = params.registrationNumber;

    if (params.search) {
      andConditions.push({
        OR: [
          { firstName: { contains: params.search, mode: "insensitive" } },
          { lastName: { contains: params.search, mode: "insensitive" } },
          { middleName: { contains: params.search, mode: "insensitive" } },
          { phone: { contains: params.search } },
          {
            registrationNumber: {
              contains: params.search,
              mode: "insensitive",
            },
          },
        ],
      });
    }

    if (andConditions.length > 0) where.AND = andConditions;

    return where;
  }
}
