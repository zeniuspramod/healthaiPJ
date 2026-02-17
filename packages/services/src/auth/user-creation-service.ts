import {
  managementDb,
  getTenantContext,
  getDiagnosticTenantContext,
  getDentalTenantContext,
  getHospitalTenantContext,
} from "@healthai/database";
import { AuthIdentityService } from "./auth-identity-service";
import { UserValidationService } from "../validation/user-validation-service";

// ---------------------------------------------------------------------------
// CONSTANTS — Hospital Staff Provisioning Defaults
// ---------------------------------------------------------------------------

const HOSPITAL_STAFF_DEFAULTS = {
  category: "admin",
  employmentType: "full_time",
  designation: "Hospital Administrator",
  status: "active",
} as const;

const EMPLOYEE_ID_PREFIX = "EMP";
const EMPLOYEE_ID_PAD_LENGTH = 4;
const HOSPITAL_ADMIN_ROLE_NAME = "admin";

/**
 * Maximum retry attempts for employee ID generation
 */
const EMPLOYEE_ID_MAX_RETRIES = 5;

/**
 * Base delay in milliseconds for exponential backoff
 */
const EMPLOYEE_ID_BACKOFF_DELAY_MS = 10;

/** Minimal Prisma client shape needed by hospital staff provisioning helpers */
interface HospitalStaffDb {
  staffMember: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findFirst: (
      ...args: any[]
    ) => Promise<{ employeeId: string; id?: string } | null>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    create: (...args: any[]) => Promise<unknown>;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    count: (...args: any[]) => Promise<number>;
  };
  role: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    findUnique: (...args: any[]) => Promise<{ id: string } | null>;
  };
  userRole: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    create: (...args: any[]) => Promise<unknown>;
  };
}

export interface CreateUserInput {
  email: string;
  password?: string;
  firstName: string;
  lastName: string;
  role: string;
  tenantId?: string;
  portal: string; // 'super_admin' | 'tenant' | 'hospital' | 'patient' | 'diagnostic'

  // Additional profile fields
  phone?: string;
  patientId?: string; // For linking to Patient record
  staffType?: string;
  specialty?: string;
  qualification?: string;
  registrationNo?: string;
}

export class UserCreationService {
  /**
   * Orchestrates the creation of a user:
   * 1. Validates platform-wide email uniqueness
   * 2. Creates Profile (Target DB) without password fields
   * 3. Creates AuthIdentity (Management DB) with proper linking
   * 4. Rollbacks Profile if Identity creation fails (Best Effort Transaction)
   */
  static async createUser(
    input: CreateUserInput,
  ): Promise<{ identityId: string; userId: string }> {
    console.log(
      `[UserCreation] Starting creation for ${input.email} in ${input.portal}`,
    );

    // 1. Validate platform-wide email uniqueness at AuthIdentity level
    const existing = await AuthIdentityService.findIdentity(input.email);
    if (existing) {
      if (existing.isActive) {
        throw new Error(
          `User with email ${input.email} already exists across the platform`,
        );
      }

      // Reactivation Flow
      console.log(`[UserCreation] Reactivating user ${input.email}`);
      await managementDb.authIdentity.update({
        where: { email: input.email },
        data: {
          isActive: true,
          role: input.role,
        },
      });

      // Update Target DB Profile
      if (existing.userId) {
        await this.reactivateProfile(input, existing.userId);
      }

      return { identityId: existing.id, userId: existing.userId || "" };
    }

    let identityId: string | null = null;
    let userId: string | null = null;

    try {
      // 2. Prepare Profile Data Creation Logic (We do this SECOND but inside a try/catch block to manage rollback)
      // Actually, we must create the Identity first to generate the ID or we can generate IDs.
      // But usually we want the Identity to point to the User ID.
      // PROBLEM: We need the User ID for the Identity, but we need the Identity to be secure.
      // SOLUTION: Create Profile first? No, if Profile succeeds but Identity fails, we have an orphan profile with no login.
      //           Create Identity first? Yes. Identity ID is independent. Identity has `userId` field.
      //           So we need to create Profile, get ID, then Create Identity.
      //           IF Identity fails, DELETE Profile.

      // Wait, we designed "Strict Transaction".
      // Ideally distributed transaction (2PC) or SAGA.
      // Simplest: Create Profile -> Create Identity. If Identity fails -> Delete Profile.

      // Let's create the profile first to get the User ID.
      userId = await this.createProfileInTargetDb(input);

      try {
        // 3. Create Identity
        const identity = await AuthIdentityService.createIdentity({
          email: input.email,
          password: input.password,
          userId: userId,
          tenantId: input.tenantId,
          portal: input.portal,
          role: input.role,
          firstName: input.firstName,
          lastName: input.lastName,
        });
        identityId = identity.id;

        console.log(`[UserCreation] Successfully created user ${input.email}`);
        return { identityId, userId };
      } catch (identityError) {
        console.error(
          `[UserCreation] Identity creation failed. Rolling back profile for ${input.email}`,
          identityError,
        );
        await this.rollbackProfile(input, userId);
        throw identityError;
      }
    } catch (error) {
      console.error(
        `[UserCreation] Failed to create user ${input.email}`,
        error,
      );
      throw error;
    }
  }

  /**
   * Determines the correct database context based on tenant type
   * 
   * @param tenantId - Tenant identifier
   * @returns Tenant type from management database
   */
  private static async getTenantType(tenantId: string): Promise<string | null> {
    const tenant = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      select: { type: true },
    });
    return tenant?.type || null;
  }

  /**
   * Check if a tenant is a diagnostic center
   * Used to determine which database context to use
   */
  private static async isDiagnosticCenter(tenantId: string): Promise<boolean> {
    const tenantType = await this.getTenantType(tenantId);
    return tenantType === "diagnostic_center";
  }

  /**
   * Check if a tenant is a dental clinic
   * Used to determine which database context to use (dental vs application)
   */
  private static async isDentalClinic(tenantId: string): Promise<boolean> {
    const tenant = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      include: {
        specialties: {
          include: {
            specialty: true,
          },
        },
      },
    });

    if (!tenant || tenant.type !== "clinic") {
      return false;
    }

    return tenant.specialties.some((ts) => ts.specialty.name === "Dental");
  }

  /**
   * Check if a tenant is a hospital
   * Used to determine which database context to use (hospital vs application)
   */
  private static async isHospital(tenantId: string): Promise<boolean> {
    const tenantType = await this.getTenantType(tenantId);
    return tenantType === "hospital";
  }

  private static async createProfileInTargetDb(
    input: CreateUserInput,
  ): Promise<string> {
    // Super Admin Profile
    if (input.portal === "super_admin") {
      const admin = await managementDb.superAdmin.create({
        data: {
          email: input.email,
          // password explicitly excluded - handled by AuthIdentity
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          isActive: true,
        },
      });
      return admin.id;
    }

    // For tenant-based users, determine the correct database by tenant type
    // This ensures users are created in the correct schema regardless of portal parameter
    if (input.tenantId) {
      // Priority 1: Diagnostic Center (check tenant type, not just portal parameter)
      if (await this.isDiagnosticCenter(input.tenantId)) {
        const { db } = await getDiagnosticTenantContext(input.tenantId);

        // Check if user already exists in diagnostic DB to avoid unique constraint error
        const existingUser = await db.user.findUnique({
          where: { email: input.email },
        });

        if (existingUser) {
          console.log(
            `[UserCreation] User ${input.email} already exists in diagnostic DB. Linking to existing profile.`,
          );
          return existingUser.id;
        }

        /**
         * Create user in diagnostic database
         * 
         * Note: staffType, specialty, qualification, and registrationNo fields
         * only exist in the diagnostic schema. They are conditionally included
         * using spread operators to maintain compatibility with other schemas
         * (hospital, dental, application) that don't have these fields.
         * 
         * This prevents Prisma errors when the same CreateUserInput interface
         * is used across different database contexts.
         */
        const user = await db.user.create({
          data: {
            email: input.email,
            // password explicitly excluded - handled by AuthIdentity
            firstName: input.firstName,
            lastName: input.lastName,
            role: input.role,
            tenantId: input.tenantId,
            phone: input.phone || "",
            // Diagnostic-specific fields (conditionally included for schema compatibility)
            ...(input.staffType && { staffType: input.staffType }),
            ...(input.specialty && { specialty: input.specialty }),
            ...(input.qualification && { qualification: input.qualification }),
            ...(input.registrationNo && { registrationNo: input.registrationNo }),
            isActive: true,
          },
        });
        console.log(
          `[UserCreation] Successfully created user in diagnostic DB: ${user.id}`,
        );
        return user.id;
      }

      // Priority 2: Hospital (check tenant type)
      if (await this.isHospital(input.tenantId)) {
        console.log(
          `[UserCreation] Creating user in HOSPITAL database for tenant: ${input.tenantId}`,
        );
        const { db } = await getHospitalTenantContext(input.tenantId);

        // Check if user already exists in hospital DB to avoid unique constraint error
        // Hospital schema uses composite unique on [tenantId, email]
        const existingUser = await db.user.findUnique({
          where: {
            tenantId_email: {
              tenantId: input.tenantId,
              email: input.email,
            },
          },
        });

        if (existingUser) {
          console.log(
            `[UserCreation] User ${input.email} already exists in hospital DB. Linking to existing profile.`,
          );
          return existingUser.id;
        }

        const user = await db.user.create({
          data: {
            email: input.email,
            firstName: input.firstName,
            lastName: input.lastName,
            tenantId: input.tenantId,
            phone: input.phone || "",
            isActive: true,
            isVerified: false,
          },
        });

        // Provision StaffMember + admin UserRole for the hospital admin (Req 2.1, 2.2)
        try {
          await this.provisionHospitalStaff(db, input, user.id);
        } catch (staffError) {
          console.error(
            `[UserCreation] StaffMember/UserRole creation failed. Rolling back hospital user ${user.id}`,
            staffError,
          );
          await this.rollbackProfile(input, user.id);
          throw staffError;
        }

        console.log(
          `[UserCreation] Successfully created user + staff in hospital DB: ${user.id}`,
        );
        return user.id;
      }

      // Priority 3: Dental Clinic (check tenant type and specialty)
      if (await this.isDentalClinic(input.tenantId)) {
        console.log(
          `[UserCreation] Creating user in DENTAL database for tenant: ${input.tenantId}`,
        );
        const { db } = await getDentalTenantContext(input.tenantId);

        // Check if user already exists in dental DB to avoid unique constraint error
        const existingUser = await db.user.findUnique({
          where: { email: input.email },
        });

        if (existingUser) {
          console.log(
            `[UserCreation] User ${input.email} already exists in dental DB. Linking to existing profile.`,
          );
          return existingUser.id;
        }

        // Prepare and validate user data to ensure no password is set
        // NOTE: Dental schema does NOT have patientId field
        const userData = {
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          role: input.role,
          tenantId: input.tenantId,
          phone: input.phone || "",
          isActive: true,
          // password field explicitly excluded
          // patientId field does NOT exist in dental schema
        };

        // Validate user data follows authentication architecture requirements
        UserValidationService.validateUserCreation(userData);

        const user = await db.user.create({
          data: userData,
        });

        console.log(
          `[UserCreation] Successfully created user in dental DB: ${user.id}`,
        );
        return user.id;
      }

      // Priority 4: Application/Tenant Database (fallback for other clinic types)
      const { db } = await getTenantContext(input.tenantId);

      // Check if user already exists in application DB to avoid unique constraint error
      const existingUser = await db.user.findUnique({
        where: { email: input.email },
      });

      if (existingUser) {
        console.log(
          `[UserCreation] User ${input.email} already exists in application DB. Linking to existing profile.`,
        );
        return existingUser.id;
      }

      // Prepare and validate user data to ensure no password is set
      const userData = {
        email: input.email,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
        tenantId: input.tenantId,
        phone: input.phone || "",
        patientId: input.patientId || null,
        isActive: true,
        // password field explicitly excluded
      };

      // Validate user data follows authentication architecture requirements
      UserValidationService.validateUserCreation(userData);

      const user = await db.user.create({
        data: userData,
      });
      console.log(
        `[UserCreation] Successfully created user in application DB: ${user.id}`,
      );
      return user.id;
    }

    throw new Error("Invalid Target for User Creation");
  }

  /**
   * Generate the next sequential employee ID for a hospital tenant with retry logic.
   *
   * Uses optimistic locking with exponential backoff to handle concurrent requests.
   * Replicates StaffMemberRepository.getNextEmployeeId() logic inline
   * since we cannot import from the hospital app into the shared package.
   *
   * @param db - Hospital database client
   * @param tenantId - Tenant identifier
   * @returns Unique employee ID in format: EMP-YYYY-NNNN
   * @throws {Error} If unable to generate unique ID after max retries
   */
  private static async generateNextEmployeeId(
    db: Pick<HospitalStaffDb, "staffMember">,
    tenantId: string,
  ): Promise<string> {
    const year = new Date().getFullYear();
    const prefix = `${EMPLOYEE_ID_PREFIX}-${year}-`;

    for (let attempt = 0; attempt < EMPLOYEE_ID_MAX_RETRIES; attempt++) {
      const candidateId = await this.generateCandidateEmployeeId(
        db,
        tenantId,
        prefix,
      );

      const exists = await this.employeeIdExists(db, tenantId, candidateId);

      if (!exists) {
        return candidateId;
      }

      await this.waitWithExponentialBackoff(attempt);
    }

    throw new Error(
      `Failed to generate unique employee ID after ${EMPLOYEE_ID_MAX_RETRIES} attempts`,
    );
  }

  /**
   * Generates a candidate employee ID based on the last employee
   *
   * @param db - Hospital database client
   * @param tenantId - Tenant identifier
   * @param prefix - Employee ID prefix with year
   * @returns Candidate employee ID
   */
  private static async generateCandidateEmployeeId(
    db: Pick<HospitalStaffDb, "staffMember">,
    tenantId: string,
    prefix: string,
  ): Promise<string> {
    const lastEmployee = await db.staffMember.findFirst({
      where: { tenantId, employeeId: { startsWith: prefix } },
      orderBy: { employeeId: "desc" },
      select: { employeeId: true },
    });

    const nextNumber = this.calculateNextEmployeeNumber(
      lastEmployee?.employeeId,
    );
    return `${prefix}${String(nextNumber).padStart(EMPLOYEE_ID_PAD_LENGTH, "0")}`;
  }

  /**
   * Calculates the next employee number from the last employee ID
   *
   * @param lastEmployeeId - Last employee ID or undefined
   * @returns Next employee number
   */
  private static calculateNextEmployeeNumber(
    lastEmployeeId: string | undefined,
  ): number {
    if (!lastEmployeeId) {
      return 1;
    }

    const parts = lastEmployeeId.split("-");
    const lastNumber = parseInt(parts[parts.length - 1], 10);

    if (isNaN(lastNumber)) {
      return 1;
    }

    return lastNumber + 1;
  }

  /**
   * Checks if an employee ID already exists for the tenant
   *
   * @param db - Hospital database client
   * @param tenantId - Tenant identifier
   * @param employeeId - Employee ID to check
   * @returns True if exists, false otherwise
   */
  private static async employeeIdExists(
    db: Pick<HospitalStaffDb, "staffMember">,
    tenantId: string,
    employeeId: string,
  ): Promise<boolean> {
    const count = await db.staffMember.count({
      where: { tenantId, employeeId },
    });
    return count > 0;
  }

  /**
   * Waits with exponential backoff based on attempt number
   *
   * @param attempt - Current attempt number (0-indexed)
   */
  private static async waitWithExponentialBackoff(
    attempt: number,
  ): Promise<void> {
    const delayMs = EMPLOYEE_ID_BACKOFF_DELAY_MS * (attempt + 1);
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  /**
   * Create StaffMember + admin UserRole for a newly created hospital User.
   * Called during super-admin tenant provisioning to ensure the admin
   * is fully provisioned from day one (Requirement 2.1, 2.2).
   */
  private static async provisionHospitalStaff(
    db: HospitalStaffDb,
    input: CreateUserInput,
    userId: string,
  ): Promise<void> {
    const tenantId = input.tenantId!;

    const employeeId = await this.generateNextEmployeeId(db, tenantId);

    await db.staffMember.create({
      data: {
        tenantId,
        userId,
        employeeId,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone || "",
        category: HOSPITAL_STAFF_DEFAULTS.category,
        employmentType: HOSPITAL_STAFF_DEFAULTS.employmentType,
        designation: HOSPITAL_STAFF_DEFAULTS.designation,
        joiningDate: new Date(),
        status: HOSPITAL_STAFF_DEFAULTS.status,
      },
    });

    const adminRole = await db.role.findUnique({
      where: { tenantId_name: { tenantId, name: HOSPITAL_ADMIN_ROLE_NAME } },
    });

    if (adminRole) {
      await db.userRole.create({
        data: {
          tenantId,
          userId,
          roleId: adminRole.id,
          assignedBy: userId,
          assignedAt: new Date(),
          isActive: true,
        },
      });
    }
  }

  private static async reactivateProfile(
    input: CreateUserInput,
    userId: string,
  ) {
    try {
      if (input.portal === "super_admin") {
        await managementDb.superAdmin.update({
          where: { id: userId },
          data: { isActive: true },
        });
      } else if (input.portal === "diagnostic" && input.tenantId) {
        const { db } = await getDiagnosticTenantContext(input.tenantId);
        await db.user.update({
          where: { id: userId },
          data: { isActive: true },
        });
      } else if (input.tenantId && (await this.isHospital(input.tenantId))) {
        console.log(`[UserCreation] Reactivating user in HOSPITAL database`);
        const { db } = await getHospitalTenantContext(input.tenantId);
        await db.user.update({
          where: { id: userId },
          data: { isActive: true },
        });
      } else if (
        input.tenantId &&
        (await this.isDentalClinic(input.tenantId))
      ) {
        console.log(`[UserCreation] Reactivating user in DENTAL database`);
        const { db } = await getDentalTenantContext(input.tenantId);
        await db.user.update({
          where: { id: userId },
          data: { isActive: true },
        });
      } else if (input.tenantId) {
        const { db } = await getTenantContext(input.tenantId);
        await db.user.update({
          where: { id: userId },
          data: { isActive: true },
        });
      }
    } catch (error) {
      console.warn(
        `[UserCreation] Failed to reactivate profile for ${input.email} (ID: ${userId})`,
        error,
      );
      // Non-blocking? If profile is missing (hard deleted) but identity exists, we might need to recreate profile?
      // For now, assuming soft-delete consistency.
    }
  }

  private static async rollbackProfile(input: CreateUserInput, userId: string) {
    try {
      if (input.portal === "super_admin") {
        await managementDb.superAdmin.delete({ where: { id: userId } });
      } else if (input.portal === "diagnostic" && input.tenantId) {
        const { db } = await getDiagnosticTenantContext(input.tenantId);
        await db.user.delete({ where: { id: userId } });
      } else if (input.tenantId && (await this.isHospital(input.tenantId))) {
        console.log(`[UserCreation] Rolling back user in HOSPITAL database`);
        const { db } = await getHospitalTenantContext(input.tenantId);
        await db.user.delete({ where: { id: userId } });
      } else if (
        input.tenantId &&
        (await this.isDentalClinic(input.tenantId))
      ) {
        console.log(`[UserCreation] Rolling back user in DENTAL database`);
        const { db } = await getDentalTenantContext(input.tenantId);
        await db.user.delete({ where: { id: userId } });
      } else if (input.tenantId) {
        const { db } = await getTenantContext(input.tenantId);
        await db.user.delete({ where: { id: userId } });
      }
    } catch (error) {
      console.error(
        `[UserCreation] CRITICAL: Failed to rollback profile ${userId} for ${input.email}`,
        error,
      );
      // Alerting should happen here
    }
  }

  /**
   * Validates platform-wide email uniqueness
   * This ensures duplicate emails are rejected across all portals
   */
  static async validateEmailUniqueness(email: string): Promise<void> {
    const existing = await AuthIdentityService.findIdentity(email);
    if (existing && existing.isActive) {
      throw new Error(`Email ${email} is already registered on the platform`);
    }
  }

  /**
   * Public Helper: Rollback BOTH Identity and Profile.
   * Use this if you have successfully created a User via this service,
   * but subsequent steps (e.g. creating StaffMember) failed.
   */
  static async deleteUserAndIdentity(
    email: string,
    userId: string,
    portal: string,
    tenantId?: string,
  ) {
    console.warn(`[UserCreation] Triggering Full Rollback for ${email}`);

    // 1. Delete Identity
    try {
      await managementDb.authIdentity.delete({ where: { email } });
    } catch (e) {
      console.error(`[UserCreation] Failed to delete identity for ${email}`, e);
    }

    // 2. Delete Profile
    await this.rollbackProfile(
      {
        email,
        portal,
        tenantId,
        firstName: "", // Dummy vals for type check
        lastName: "",
        role: "",
      },
      userId,
    );
  }
}
