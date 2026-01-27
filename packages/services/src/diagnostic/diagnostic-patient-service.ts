import { getDiagnosticTenantContext } from "@healthai/database";
import { generateDiagnosticMRN } from "../utils/diagnostic-mrn-generator";
//test pramod
type PatientCreateData = {
  firstName: string;
  lastName: string;
  phone: string;
  gender: "male" | "female" | "other";
  dateOfBirth?: Date | string | null;
  age?: number | null; // Added age field
  email?: string;
  address?: string; // Keep for backward compatibility
  addressLine1?: string;
  city?: string;
  state?: string;
  pincode?: string;
  aadharNumber?: string;
  abhaId?: string;
  whatsappConsent?: boolean;
};

type PatientUpdateData = Partial<PatientCreateData>;

/**
 * Patient Service
 * Handles patient creation, search, and management
 * Following ADR-001: All database access through service layer
 */
export class DiagnosticPatientService {
  /**
   * Create new patient with auto-generated MRN
   */
  static async createPatient(
    tenantId: string,
    tenantName: string,
    data: PatientCreateData,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Parse date of birth if provided
    let dateOfBirth: Date | null = null;
    if (data.dateOfBirth) {
      if (
        typeof data.dateOfBirth === "string" &&
        data.dateOfBirth.trim() !== ""
      ) {
        const parsedDate = new Date(data.dateOfBirth);
        if (!isNaN(parsedDate.getTime())) {
          dateOfBirth = parsedDate;
        }
      } else if (data.dateOfBirth instanceof Date) {
        dateOfBirth = data.dateOfBirth;
      }
    }

    // Generate MRN using the diagnostic utility
    const mrn = await generateDiagnosticMRN(db, tenantId, tenantName);

    // Create patient
    const patient = await db.patient.create({
      data: {
        tenantId,
        mrn,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        gender: data.gender,
        dateOfBirth,
        age: data.age, // Save age field if provided
        email: data.email,
        addressLine1: data.addressLine1 || data.address || "",
        city: data.city || "",
        state: data.state || "",
        pincode: data.pincode || "",
        aadharNumber: data.aadharNumber,
        abhaId: data.abhaId,
        whatsappConsent: data.whatsappConsent || false,
      },
    });

    return patient;
  }

  /**
   * Get patients with optional search and pagination
   *
   * @param tenantId - Tenant identifier
   * @param options - Filter and pagination options
   * @returns Object with patients array and total count
   *
   * Business Logic:
   * - Filters by isActive: true (only active patients)
   * - Supports search across firstName, lastName, phone
   * - Case-insensitive search for names
   * - Case-sensitive search for phone
   * - Default pagination: 10 results
   * - Supports lazy loading with skip parameter
   * - Calculates age from dateOfBirth if available
   *
   * Validations:
   * - Tenant context required
   * - Search is optional
   * - Skip and take are optional with defaults
   */
  static async getPatients(
    tenantId: string,
    options?: {
      search?: string;
      skip?: number;
      take?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build where clause
    const where: any = {
      tenantId,
      isActive: true,
    };

    // Apply search filter if provided
    if (options?.search) {
      where.OR = [
        { firstName: { contains: options.search, mode: "insensitive" } },
        { lastName: { contains: options.search, mode: "insensitive" } },
        { phone: { contains: options.search } },
      ];
    }

    // Get total count for pagination
    const total = await db.patient.count({ where });

    // Execute query with pagination
    const patients = await db.patient.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: options?.skip || 0,
      take: options?.take || 10, // Default to 10 for lazy loading
    });

    // Calculate age: prioritize dateOfBirth, fallback to age field
    const patientsWithAge = patients.map((patient) => {
      let calculatedAge = patient.age; // Use existing age field as fallback

      // If dateOfBirth exists, calculate age from it (takes priority)
      if (patient.dateOfBirth) {
        try {
          calculatedAge =
            new Date().getFullYear() -
            new Date(patient.dateOfBirth).getFullYear();
        } catch {
          // If calculation fails, keep the existing age field value
          calculatedAge = patient.age;
        }
      }

      return {
        ...patient,
        age: calculatedAge,
      };
    });

    return {
      patients: patientsWithAge,
      total,
      pageSize: options?.take || 10,
      currentPage: Math.floor((options?.skip || 0) / (options?.take || 10)) + 1,
    };
  }

  /**
   * Search patients by name or phone
   */
  static async searchPatients(tenantId: string, query: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Check if query is a phone number (digits only)
    const isPhoneSearch = /^\d+$/.test(query);

    const patients = await db.patient.findMany({
      where: {
        tenantId,
        OR: isPhoneSearch
          ? [{ phone: { contains: query } }]
          : [
              { firstName: { contains: query, mode: "insensitive" } },
              { lastName: { contains: query, mode: "insensitive" } },
              { mrn: { contains: query, mode: "insensitive" } },
            ],
      },
      select: {
        id: true,
        mrn: true,
        firstName: true,
        lastName: true,
        phone: true,
        email: true,
        gender: true,
        dateOfBirth: true,
        addressLine1: true,
        city: true,
        state: true,
        pincode: true,
      },
      take: 20,
      orderBy: { createdAt: "desc" },
    });

    // Calculate age from dateOfBirth
    return patients.map((patient) => ({
      ...patient,
      age: patient.dateOfBirth
        ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear()
        : null,
    }));
  }

  /**
   * Get patient by ID with related data
   *
   * @param tenantId - Tenant identifier
   * @param patientId - Patient ID
   * @returns Patient with related appointments, lab orders, lab results, imaging orders, and consultations
   *
   * Business Logic:
   * - Verifies tenant ownership
   * - Includes last 10 appointments (desc by date)
   * - Includes last 10 lab orders (desc by createdAt)
   * - Includes last 20 lab results (desc by date)
   * - Includes last 10 imaging orders (desc by date)
   * - Includes last 10 consultations (desc by date)
   *
   * Validations:
   * - Patient must exist
   * - Patient must belong to tenant
   *
   * @throws Error if patient not found
   */
  static async getPatientById(tenantId: string, patientId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const patient = await db.patient.findFirst({
      where: {
        id: patientId,
        tenantId,
      },
      include: {
        appointments: {
          take: 10,
          orderBy: { appointmentDate: "desc" },
        },
        labOrders: {
          take: 10,
          orderBy: { createdAt: "desc" },
        },
        labResults: {
          take: 20,
          orderBy: { createdAt: "desc" },
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                items: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
        imagingOrders: {
          take: 10,
          orderBy: { createdAt: "desc" },
        },
        consultations: {
          take: 10,
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!patient) {
      throw new Error("Patient not found");
    }

    return patient;
  }

  /**
   * Get patient by MRN
   */
  static async getPatientByMRN(tenantId: string, mrn: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const patient = await db.patient.findFirst({
      where: {
        mrn,
        tenantId,
      },
    });

    if (!patient) {
      throw new Error("Patient not found");
    }

    return patient;
  }

  /**
   * Update patient details
   */
  static async updatePatient(
    tenantId: string,
    patientId: string,
    data: PatientUpdateData,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Parse date of birth if provided
    let dateOfBirth: Date | null | undefined = undefined;
    if (data.dateOfBirth !== undefined) {
      if (data.dateOfBirth === null) {
        dateOfBirth = null;
      } else if (
        typeof data.dateOfBirth === "string" &&
        data.dateOfBirth.trim() !== ""
      ) {
        const parsedDate = new Date(data.dateOfBirth);
        if (!isNaN(parsedDate.getTime())) {
          dateOfBirth = parsedDate;
        }
      } else if (data.dateOfBirth instanceof Date) {
        dateOfBirth = data.dateOfBirth;
      }
    }

    const patient = await db.patient.updateMany({
      where: { id: patientId, tenantId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        gender: data.gender,
        dateOfBirth,
        age: data.age,
        email: data.email,
        addressLine1: data.addressLine1 || data.address,
        city: data.city,
        state: data.state,
        pincode: data.pincode,
        aadharNumber: data.aadharNumber,
        abhaId: data.abhaId,
        whatsappConsent: data.whatsappConsent,
      },
    });

    if (patient.count === 0) {
      throw new Error("Patient not found or access denied");
    }

    return { id: patientId };
  }

  /**
   * List all patients with pagination
   */
  static async listPatients(
    tenantId: string,
    options?: {
      skip?: number;
      take?: number;
      orderBy?: "name" | "createdAt" | "mrn";
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orderByClause =
      options?.orderBy === "name"
        ? { firstName: "asc" as const }
        : options?.orderBy === "mrn"
          ? { mrn: "asc" as const }
          : { createdAt: "desc" as const };

    const patients = await db.patient.findMany({
      where: { tenantId },
      skip: options?.skip,
      take: options?.take || 50,
      orderBy: orderByClause,
    });

    return patients;
  }

  /**
   * Get patient statistics (total visits, pending orders, etc.)
   */
  static async getPatientStats(tenantId: string, patientId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const patient = await db.patient.findFirst({
      where: { id: patientId, tenantId },
      include: {
        labOrders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            netAmount: true,
            createdAt: true,
          },
        },
        imagingOrders: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            amount: true,
            createdAt: true,
          },
        },
        appointments: {
          select: {
            id: true,
            appointmentNumber: true,
            status: true,
            appointmentDate: true,
          },
        },
      },
    });

    if (!patient) {
      throw new Error("Patient not found");
    }

    // Calculate stats
    const totalLabOrders = patient.labOrders.length;
    const totalImagingOrders = patient.imagingOrders.length;
    const totalAppointments = patient.appointments.length;

    const pendingLabOrders = patient.labOrders.filter(
      (o) => o.status === "pending",
    ).length;
    const pendingImagingOrders = patient.imagingOrders.filter(
      (o) => o.status === "pending",
    ).length;

    const totalLabRevenue = patient.labOrders.reduce(
      (sum, order) => sum + (order.netAmount || 0),
      0,
    );
    const totalImagingRevenue = patient.imagingOrders.reduce(
      (sum, order) => sum + (order.amount || 0),
      0,
    );
    const totalRevenue = totalLabRevenue + totalImagingRevenue;

    return {
      patient,
      stats: {
        totalVisits: totalLabOrders + totalImagingOrders,
        totalLabOrders,
        totalImagingOrders,
        totalAppointments,
        pendingLabOrders,
        pendingImagingOrders,
        totalRevenue,
        totalLabRevenue,
        totalImagingRevenue,
      },
    };
  }
}
