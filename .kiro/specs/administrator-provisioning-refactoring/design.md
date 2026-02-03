# Administrator Provisioning Service Refactoring - Design Document

## Overview

This design document outlines the refactoring of the monolithic `AdministratorProvisioningService` (1,679 lines) into a set of focused, single-responsibility services following the established patterns from the tenant service refactoring and the `service-template.ts` standard.

## Design Principles

1. **Single Responsibility Principle**: Each service has ONE clear purpose
2. **DRY (Don't Repeat Yourself)**: Zero code duplication through shared utilities
3. **Service Template Compliance**: All services follow `service-template.ts`
4. **Orchestrator Pattern**: Facade service delegates to specialized services
5. **Type Safety**: 100% TypeScript, no `any` types
6. **Testability**: Small, focused methods that are easy to test
7. **Backward Compatibility**: Existing code continues to work during migration
8. **Leverage Existing Infrastructure**: Use existing services instead of creating new abstractions

## Key Design Decisions

### Decision 1: Remove Bulk Administrator Creation

**Rationale**: Investigation revealed that bulk administrator creation functionality (`bulkProvisionAdministrators()` and `parseBulkCSV()`) exists in the service but is **NOT used anywhere** in the codebase:

- No API endpoints for bulk admin operations
- No frontend components for CSV upload or bulk creation
- Only single administrator creation is used (POST endpoint in `apps/super-admin/app/api/tenants/[id]/admins/route.ts`)

**Impact**:

- Removes `AdministratorBulkService` from design
- Reduces total services from 8 to 6 specialized services + 2 utility modules
- Simplifies implementation and testing
- Can be added later if needed (YAGNI principle)

### Decision 2: Password Operations via AuthIdentityService

**Rationale**: Passwords are ONLY stored in `authIdentities` table in management DB, never in tenant databases (diagnostic/dental/application).

**Impact**:

- No `AdministratorPasswordService` needed
- Password operations delegated to existing `AuthIdentityService`:
  - `AuthIdentityService.updatePassword()`
  - `AuthIdentityService.verifyPassword()`
  - `AuthIdentityService.generateActivationToken()`
  - `AuthIdentityService.storeVerificationToken()`
- Password strength validation remains in administrator utilities

### Decision 3: Database Routing via Utility Functions

**Rationale**: Leverage existing infrastructure services instead of creating custom adapter class.

**Impact**:

- No `AdministratorDatabaseAdapter` class
- Database routing logic in utility functions using:
  - `getTenantContext()` for application database (handles both shared and isolated)
  - `getDiagnosticTenantContext()` for diagnostic database (handles both shared and isolated)
  - `getDentalTenantContext()` for dental database (handles both shared and isolated)
- Context functions already handle isolated databases internally with proper connection pooling
- Follows established patterns in codebase

### Decision 4: Move Tenant Configuration to TenantConfigService

**Rationale**: `ensureTenantConfiguration()` method (178 lines) creates tenant configuration, which is tenant configuration work, not administrator provisioning.

**Impact**:

- Move method to `TenantConfigService.ensureConfigExists()`
- Administrator services call `TenantConfigService.ensureConfigExists()` before operations
- Correct separation of concerns
- Reduces administrator service complexity

## Architecture Overview

### Service Structure

```
packages/services/src/platform/administrator/
├── administrator-orchestrator.service.ts    # Facade (main entry point)
├── administrator-creation.service.ts        # Create administrators
├── administrator-lifecycle.service.ts       # Activate/deactivate/delete
├── administrator-query.service.ts           # List/get administrators
├── administrator-notification.service.ts    # Email notifications
├── administrator-utils.ts                   # Shared utilities + DB routing
├── administrator-logger.ts                  # Structured logging
└── administrator-types.ts                   # Type definitions
```

### Service Responsibilities

| Service                          | Responsibility                      | Lines | Dependencies                               |
| -------------------------------- | ----------------------------------- | ----- | ------------------------------------------ |
| AdministratorOrchestratorService | Coordinate operations, maintain API | ~200  | All services                               |
| AdministratorCreationService     | Create administrator accounts       | ~150  | UserCreationService, TenantConfigService   |
| AdministratorLifecycleService    | Manage admin lifecycle              | ~150  | AuthIdentityService, utils                 |
| AdministratorQueryService        | Retrieve administrators             | ~150  | utils                                      |
| AdministratorNotificationService | Email notifications                 | ~100  | Email service                              |
| administrator-utils.ts           | Shared utilities + DB routing       | ~150  | Database contexts, infrastructure services |
| administrator-logger.ts          | Structured logging                  | ~50   | AuditService                               |

**Total**: ~950 lines (vs 1,679 original) with zero duplication

**Note**: Bulk operations removed (not used), password operations delegated to `AuthIdentityService`

## Detailed Service Designs

### 1. administrator-utils.ts

**Purpose**: Shared utility functions including database routing logic

**Key Functions**:

```typescript
// Database routing
export async function determineTargetDatabase(
  tenantId: string,
): Promise<DatabaseTarget>;
export async function getUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<User | null>;
export async function updateUserInDatabase(
  tenantId: string,
  userId: string,
  data: UpdateUserData,
): Promise<User>;
export async function createUserInDatabase(
  tenantId: string,
  data: CreateUserData,
): Promise<User>;
export async function deleteUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<void>;
export async function listUsersFromDatabase(
  tenantId: string,
  filters?: UserFilters,
): Promise<User[]>;

// Tenant type detection
export async function isDentalClinic(tenantId: string): Promise<boolean>;

// Validation
export function validatePasswordStrength(password: string): ValidationResult;
export function validateEmail(email: string): boolean;
export function validatePhone(phone: string): boolean;

// Portal determination
export async function determinePortal(
  tenantId: string,
): Promise<"tenant" | "diagnostic" | "dental">;
```

**Database Routing Logic**:

```typescript
/**
 * Determine target database for a tenant
 */
export async function determineTargetDatabase(
  tenantId: string,
): Promise<DatabaseTarget> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: tenantId },
    select: {
      type: true,
      deploymentModel: true,
      specialties: {
        include: { specialty: true },
      },
    },
  });

  if (!tenant) {
    throw new Error(`Tenant not found: ${tenantId}`);
  }

  return {
    type: tenant.deploymentModel === "isolated" ? "isolated" : "shared",
    organizationType: tenant.type,
    isDental: await isDentalClinic(tenantId),
  };
}

/**
 * Get user from appropriate database
 *
 * Note: getTenantContext, getDiagnosticTenantContext, and getDentalTenantContext
 * already handle isolated databases internally. They check the deployment model
 * and create the appropriate Prisma client with proper connection pooling.
 */
export async function getUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<User | null> {
  const target = await determineTargetDatabase(tenantId);

  // Diagnostic center (shared or isolated - context handles both)
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    });
  }

  // Dental clinic (shared or isolated - context handles both)
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    });
  }

  // Application database - hospital/clinic/practice (shared or isolated - context handles both)
  const { db } = await getTenantContext(tenantId);
  return db.user.findUnique({
    where: { id: userId, tenantId },
  });
}

/**
 * Update user in appropriate database
 *
 * Note: Context functions handle both shared and isolated deployments.
 * No need for separate isolated database logic.
 */
export async function updateUserInDatabase(
  tenantId: string,
  userId: string,
  data: UpdateUserData,
): Promise<User> {
  const target = await determineTargetDatabase(tenantId);

  // Diagnostic center (shared or isolated - context handles both)
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    });
  }

  // Dental clinic (shared or isolated - context handles both)
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    });
  }

  // Application database - hospital/clinic/practice (shared or isolated - context handles both)
  const { db } = await getTenantContext(tenantId);
  return db.user.update({
    where: { id: userId, tenantId },
    data,
  });
}
```

**Password Validation**:

```typescript
/**
 * Validate password strength
 *
 * Requirements:
 * - At least 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export function validatePasswordStrength(password: string): ValidationResult {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password must be at least 8 characters");
  }

  if (!/[A-Z]/.test(password)) {
    errors.push("Password must contain at least one uppercase letter");
  }

  if (!/[a-z]/.test(password)) {
    errors.push("Password must contain at least one lowercase letter");
  }

  if (!/[0-9]/.test(password)) {
    errors.push("Password must contain at least one number");
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push("Password must contain at least one special character");
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
```

### 2. administrator-logger.ts

**Purpose**: Structured logging with consistent format

```typescript
export class AdministratorOperationLogger {
  /**
   * Log operation step
   */
  static logStep(step: string, context: LogContext): void {
    console.log(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [INFO] Step: ${step}`,
    );
    console.log("Context:", JSON.stringify(context, null, 2));
  }

  /**
   * Log error
   */
  static logError(step: string, error: Error, context: LogContext): void {
    console.error(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [ERROR] Step: ${step}`,
    );
    console.error("Error:", error.message);
    console.error(
      "Context:",
      JSON.stringify(
        {
          ...context,
          errorMessage: error.message,
          errorStack: error.stack,
        },
        null,
        2,
      ),
    );
  }

  /**
   * Log success
   */
  static logSuccess(
    operation: string,
    context: LogContext,
    duration?: number,
  ): void {
    console.log(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [SUCCESS] Operation: ${operation}`,
    );
    if (duration) {
      console.log(`Duration: ${duration}ms`);
    }
    console.log("Context:", JSON.stringify(context, null, 2));
  }

  /**
   * Create timer for measuring operation duration
   */
  static createTimer(): Timer {
    const startTime = Date.now();
    return {
      start: () => {
        /* already started */
      },
      stop: () => Date.now() - startTime,
      duration: () => Date.now() - startTime,
    };
  }
}

interface LogContext {
  tenantId?: string;
  userId?: string;
  email?: string;
  operation?: string;
  [key: string]: any;
}

interface Timer {
  start(): void;
  stop(): number;
  duration(): number;
}
```

### 3. AdministratorCreationService

**Purpose**: Create administrator accounts

**Methods**:

```typescript
class AdministratorCreationService {
  /**
   * Create administrator account
   *
   * @param tenantId - Tenant identifier
   * @param data - Administrator data
   * @returns Created administrator
   *
   * Business Logic:
   * 1. Validate data
   * 2. Ensure tenant config exists (via TenantConfigService)
   * 3. Determine portal based on tenant type
   * 4. Create user (delegates to UserCreationService which handles both AuthIdentity and profile)
   * 5. Return created administrator
   */
  static async create(
    tenantId: string,
    data: CreateAdminData,
  ): Promise<Administrator>;

  /**
   * Validate administrator data
   */
  private static async validateData(data: CreateAdminData): Promise<void>;

  /**
   * Determine portal based on tenant type
   */
  private static async determinePortal(
    tenantId: string,
  ): Promise<"tenant" | "diagnostic" | "dental">;
}
```

**Logic Flow**:

```
create(tenantId, data)
  ↓
1. Validate data
   - Email format
   - Required fields
   - Password strength (if provided)
  ↓
2. Ensure tenant config exists
   await TenantConfigService.ensureConfigExists(tenantId)
  ↓
3. Determine portal
   portal = await determinePortal(tenantId)
  ↓
4. Create user (delegates to UserCreationService)
   user = await UserCreationService.createUser({
     email: data.email,
     firstName: data.firstName,
     lastName: data.lastName,
     role: data.role || 'admin',
     tenantId,
     portal,
     phone: data.phone,
     password: data.password  // Optional - if provided, UserCreationService passes to AuthIdentityService
   })
  ↓
5. Log success
  ↓
6. Return user
```

**Implementation**:

```typescript
export class AdministratorCreationService {
  static async create(
    tenantId: string,
    data: CreateAdminData,
  ): Promise<Administrator> {
    const timer = AdministratorOperationLogger.createTimer();

    try {
      // 1. Validate data
      await this.validateData(data);

      AdministratorOperationLogger.logStep("validation_complete", {
        tenantId,
        email: data.email,
      });

      // 2. Ensure tenant config exists
      await TenantConfigService.ensureConfigExists(tenantId);

      AdministratorOperationLogger.logStep("tenant_config_verified", {
        tenantId,
      });

      // 3. Determine portal
      const portal = await this.determinePortal(tenantId);

      // 4. Create user (delegates to UserCreationService which handles both AuthIdentity and profile)
      const user = await UserCreationService.createUser({
        email: data.email.toLowerCase(),
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role || "admin",
        tenantId,
        portal,
        phone: data.phone,
        password: data.password, // Optional - if provided, UserCreationService passes to AuthIdentityService
      });

      AdministratorOperationLogger.logSuccess(
        "administrator_created",
        {
          tenantId,
          userId: user.id,
          email: user.email,
        },
        timer.duration(),
      );

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "administrator_creation",
        error as Error,
        {
          tenantId,
          email: data.email,
        },
      );
      throw error;
    }
  }

  private static async validateData(data: CreateAdminData): Promise<void> {
    if (!data.email || !validateEmail(data.email)) {
      throw new Error("Invalid email address");
    }

    if (!data.firstName || !data.lastName) {
      throw new Error("First name and last name are required");
    }

    if (data.password) {
      const validation = validatePasswordStrength(data.password);
      if (!validation.isValid) {
        throw new Error(
          `Password validation failed: ${validation.errors.join(", ")}`,
        );
      }
    }
  }

  private static async determinePortal(
    tenantId: string,
  ): Promise<"tenant" | "diagnostic" | "dental"> {
    return determinePortal(tenantId);
  }
}
```

### 4. AdministratorLifecycleService

**Purpose**: Manage administrator lifecycle (activate/deactivate/delete)

**Methods**:

```typescript
class AdministratorLifecycleService {
  /**
   * Deactivate administrator
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns Updated administrator
   *
   * Business Logic:
   * 1. Update user in tenant database (isActive = false)
   * 2. Sync with AuthIdentity in management database
   * 3. Log action
   */
  static async deactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator>;

  /**
   * Reactivate administrator
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns Updated administrator
   */
  static async reactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator>;

  /**
   * Delete administrator (hard delete)
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns void
   *
   * Business Logic:
   * 1. Delete user from tenant database
   * 2. Delete AuthIdentity from management database
   * 3. Log action
   */
  static async delete(tenantId: string, userId: string): Promise<void>;

  /**
   * Activate administrator (set password and activate)
   *
   * @param email - Administrator email
   * @param token - Activation token
   * @param password - New password
   * @returns Success status
   */
  static async activate(
    email: string,
    token: string,
    password: string,
  ): Promise<boolean>;
}
```

**Implementation**:

```typescript
export class AdministratorLifecycleService {
  static async deactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    try {
      // 1. Update user in tenant database
      const user = await updateUserInDatabase(tenantId, userId, {
        isActive: false,
      });

      // 2. Sync with AuthIdentity
      await AuthIdentityService.updateIdentity(user.email, { isActive: false });

      AdministratorOperationLogger.logSuccess("deactivate", {
        tenantId,
        userId,
        email: user.email,
      });

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError("deactivate", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  static async reactivate(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    try {
      // 1. Update user in tenant database
      const user = await updateUserInDatabase(tenantId, userId, {
        isActive: true,
      });

      // 2. Sync with AuthIdentity
      await AuthIdentityService.updateIdentity(user.email, { isActive: true });

      AdministratorOperationLogger.logSuccess("reactivate", {
        tenantId,
        userId,
        email: user.email,
      });

      return user;
    } catch (error) {
      AdministratorOperationLogger.logError("reactivate", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  static async delete(tenantId: string, userId: string): Promise<void> {
    try {
      // 1. Get user email before deletion
      const user = await getUserFromDatabase(tenantId, userId);
      if (!user) {
        throw new Error("Administrator not found");
      }

      // 2. Delete user from tenant database
      await deleteUserFromDatabase(tenantId, userId);

      // 3. Delete AuthIdentity from management database
      await AuthIdentityService.deleteIdentity(user.email);

      AdministratorOperationLogger.logSuccess("delete", {
        tenantId,
        userId,
        email: user.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError("delete", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  static async activate(
    email: string,
    token: string,
    password: string,
  ): Promise<boolean> {
    try {
      // 1. Validate password strength
      const validation = validatePasswordStrength(password);
      if (!validation.isValid) {
        throw new Error(
          `Password validation failed: ${validation.errors.join(", ")}`,
        );
      }

      // 2. Verify token and set password (via AuthIdentityService)
      const success = await AuthIdentityService.verifyTokenAndSetPassword(
        email,
        token,
        password,
        "ACTIVATION",
      );

      if (!success) {
        throw new Error("Invalid or expired activation token");
      }

      AdministratorOperationLogger.logSuccess("activate", {
        email,
      });

      return true;
    } catch (error) {
      AdministratorOperationLogger.logError("activate", error as Error, {
        email,
      });
      throw error;
    }
  }
}
```

### 5. AdministratorQueryService

**Purpose**: Retrieve administrators

**Methods**:

```typescript
class AdministratorQueryService {
  /**
   * List administrators for a tenant
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options
   * @returns Array of administrators
   */
  static async findMany(
    tenantId: string,
    filters?: AdministratorFilters,
  ): Promise<Administrator[]>;

  /**
   * Get administrator details by ID
   *
   * @param tenantId - Tenant identifier
   * @param userId - User ID
   * @returns Administrator or null
   */
  static async findById(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null>;

  /**
   * Get administrator by email
   *
   * @param tenantId - Tenant identifier
   * @param email - Email address
   * @returns Administrator or null
   */
  static async findByEmail(
    tenantId: string,
    email: string,
  ): Promise<Administrator | null>;
}
```

**Implementation**:

```typescript
export class AdministratorQueryService {
  static async findMany(
    tenantId: string,
    filters: AdministratorFilters = {},
  ): Promise<Administrator[]> {
    try {
      // Use utility function to get users from appropriate database
      const users = await listUsersFromDatabase(tenantId, {
        role: filters.role,
        isActive:
          filters.status === "active"
            ? true
            : filters.status === "inactive"
              ? false
              : undefined,
      });

      AdministratorOperationLogger.logSuccess("list_administrators", {
        tenantId,
        count: users.length,
      });

      return users;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "list_administrators",
        error as Error,
        {
          tenantId,
        },
      );
      throw error;
    }
  }

  static async findById(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null> {
    try {
      // Get user from appropriate database
      const user = await getUserFromDatabase(tenantId, userId);

      if (!user) {
        return null;
      }

      // Get additional details from AuthIdentity
      const authIdentity = await managementDb.authIdentity.findUnique({
        where: { email: user.email },
      });

      const details: AdministratorDetails = {
        ...user,
        lastLoginAt: authIdentity?.lastLoginAt || null,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      };

      return details;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "get_administrator",
        error as Error,
        {
          tenantId,
          userId,
        },
      );
      throw error;
    }
  }

  static async findByEmail(
    tenantId: string,
    email: string,
  ): Promise<Administrator | null> {
    try {
      // Get all users and filter by email
      const users = await listUsersFromDatabase(tenantId);
      const user = users.find(
        (u) => u.email.toLowerCase() === email.toLowerCase(),
      );

      return user || null;
    } catch (error) {
      AdministratorOperationLogger.logError(
        "get_administrator_by_email",
        error as Error,
        {
          tenantId,
          email,
        },
      );
      throw error;
    }
  }
}
```

### 6. AdministratorNotificationService

**Purpose**: Send email notifications

**Methods**:

```typescript
class AdministratorNotificationService {
  /**
   * Send welcome email with activation link
   *
   * @param admin - Administrator data
   * @param activationLink - Activation link
   * @returns void
   */
  static async sendWelcomeEmail(
    admin: Administrator,
    activationLink: string,
  ): Promise<void>;

  /**
   * Send password reset email
   *
   * @param admin - Administrator data
   * @param resetLink - Password reset link
   * @returns void
   */
  static async sendPasswordResetEmail(
    admin: Administrator,
    resetLink: string,
  ): Promise<void>;
}
```

**Implementation**:

```typescript
export class AdministratorNotificationService {
  static async sendWelcomeEmail(
    admin: Administrator,
    activationLink: string,
  ): Promise<void> {
    try {
      // Get tenant details
      const tenant = await managementDb.tenant.findUnique({
        where: { id: admin.tenantId },
      });

      if (!tenant) {
        throw new Error("Tenant not found");
      }

      // Send email (non-blocking - don't throw on failure)
      await sendTenantAdminWelcomeEmail(admin.tenantId, admin.email, {
        email: admin.email,
        activationLink,
        tenantName: tenant.name,
      }).catch((error) => {
        console.error("Failed to send welcome email:", error);
        // Don't throw - email failure shouldn't block operation
      });

      AdministratorOperationLogger.logSuccess("send_welcome_email", {
        tenantId: admin.tenantId,
        email: admin.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError(
        "send_welcome_email",
        error as Error,
        {
          tenantId: admin.tenantId,
          email: admin.email,
        },
      );
      // Don't throw - email failure shouldn't block operation
    }
  }

  static async sendPasswordResetEmail(
    admin: Administrator,
    resetLink: string,
  ): Promise<void> {
    try {
      // Get tenant details
      const tenant = await managementDb.tenant.findUnique({
        where: { id: admin.tenantId },
      });

      if (!tenant) {
        throw new Error("Tenant not found");
      }

      // Send email (non-blocking - don't throw on failure)
      await sendPasswordResetEmail(admin.email, {
        resetLink,
        tenantName: tenant.name,
      }).catch((error) => {
        console.error("Failed to send password reset email:", error);
        // Don't throw - email failure shouldn't block operation
      });

      AdministratorOperationLogger.logSuccess("send_password_reset_email", {
        tenantId: admin.tenantId,
        email: admin.email,
      });
    } catch (error) {
      AdministratorOperationLogger.logError(
        "send_password_reset_email",
        error as Error,
        {
          tenantId: admin.tenantId,
          email: admin.email,
        },
      );
      // Don't throw - email failure shouldn't block operation
    }
  }
}
```

### 7. AdministratorOrchestratorService (Facade)

**Purpose**: Coordinate administrator operations and maintain backward compatibility

**Methods**:

```typescript
class AdministratorOrchestratorService {
  /**
   * Create administrator (main entry point)
   *
   * @param tenantId - Tenant identifier
   * @param data - Administrator data
   * @returns Administrator result with password/token
   */
  static async createAdministrator(
    tenantId: string,
    data: CreateAdministratorDto,
  ): Promise<AdministratorResult>;

  /**
   * List administrators
   */
  static async listAdministrators(
    tenantId: string,
    filters?: AdministratorFilters,
  ): Promise<Administrator[]>;

  /**
   * Get administrator details
   */
  static async getAdministratorDetails(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null>;

  /**
   * Deactivate administrator
   */
  static async deactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator>;

  /**
   * Reactivate administrator
   */
  static async reactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator>;

  /**
   * Delete administrator
   */
  static async deleteAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<void>;

  /**
   * Reset password (generate reset token)
   */
  static async resetPassword(
    tenantId: string,
    userId: string,
  ): Promise<{ resetToken: string; expiresAt: Date }>;

  /**
   * Activate administrator account
   */
  static async activateAdmin(
    email: string,
    token: string,
    password: string,
  ): Promise<boolean>;

  // Private helpers
  private static buildActivationLink(
    email: string,
    token: string,
    tenantId: string,
  ): string;

  private static buildPasswordResetLink(
    email: string,
    token: string,
    tenantId: string,
  ): string;
}
```

**createAdministrator Flow**:

```
createAdministrator(tenantId, data)
  ↓
1. AdministratorCreationService.create(tenantId, data)
   → Creates administrator (includes AuthIdentity creation via UserCreationService)
  ↓
2. Setup password/activation token (via AuthIdentityService)

   IF data.password provided:
     - Password already set by UserCreationService
     - No activation token needed

   IF data.password NOT provided:
     - Generate activation token
     - Store verification token (via AuthIdentityService)
  ↓
3. Send welcome email (if activation)
   IF activationToken:
     - Build activation link
     - AdministratorNotificationService.sendWelcomeEmail(admin, link)
  ↓
4. Return result
   {
     user: { id, name, email, role },
     temporaryPassword: activationToken || '',
     passwordExpiresAt: expiresAt
   }
```

**Implementation**:

```typescript
export class AdministratorOrchestratorService {
  static async createAdministrator(
    tenantId: string,
    data: CreateAdministratorDto,
  ): Promise<AdministratorResult> {
    const timer = AdministratorOperationLogger.createTimer();

    try {
      // 1. Create administrator (includes AuthIdentity creation via UserCreationService)
      const admin = await AdministratorCreationService.create(tenantId, {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        role: data.role || "admin",
        phone: data.phone,
        password: data.passwordMethod === "manual" ? data.password : undefined,
      });

      // 2. Setup password/activation token (via AuthIdentityService)
      let activationToken: string | undefined;
      let expiresAt: Date | undefined;

      if (data.passwordMethod !== "manual") {
        // Generate activation token
        activationToken = AuthIdentityService.generateActivationToken();
        expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

        // Store verification token
        await AuthIdentityService.storeVerificationToken(
          admin.email,
          activationToken,
          expiresAt,
          "ACTIVATION",
          tenantId,
        );
      }

      // 3. Send welcome email (if activation)
      if (activationToken) {
        const activationLink = this.buildActivationLink(
          admin.email,
          activationToken,
          tenantId,
        );

        await AdministratorNotificationService.sendWelcomeEmail(
          admin,
          activationLink,
        );
      }

      AdministratorOperationLogger.logSuccess(
        "create_administrator",
        {
          tenantId,
          userId: admin.id,
          email: admin.email,
        },
        timer.duration(),
      );

      return {
        user: {
          id: admin.id,
          name: `${admin.firstName} ${admin.lastName}`,
          email: admin.email,
          role: admin.role,
        },
        temporaryPassword: activationToken || "",
        passwordExpiresAt: expiresAt!,
      };
    } catch (error) {
      AdministratorOperationLogger.logError(
        "create_administrator",
        error as Error,
        {
          tenantId,
          email: data.email,
        },
      );
      throw error;
    }
  }

  static async listAdministrators(
    tenantId: string,
    filters?: AdministratorFilters,
  ): Promise<Administrator[]> {
    return AdministratorQueryService.findMany(tenantId, filters);
  }

  static async getAdministratorDetails(
    tenantId: string,
    userId: string,
  ): Promise<AdministratorDetails | null> {
    return AdministratorQueryService.findById(tenantId, userId);
  }

  static async deactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    return AdministratorLifecycleService.deactivate(tenantId, userId);
  }

  static async reactivateAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<Administrator> {
    return AdministratorLifecycleService.reactivate(tenantId, userId);
  }

  static async deleteAdministrator(
    tenantId: string,
    userId: string,
  ): Promise<void> {
    return AdministratorLifecycleService.delete(tenantId, userId);
  }

  static async resetPassword(
    tenantId: string,
    userId: string,
  ): Promise<{ resetToken: string; expiresAt: Date }> {
    try {
      // Get administrator
      const admin = await AdministratorQueryService.findById(tenantId, userId);
      if (!admin) {
        throw new Error("Administrator not found");
      }

      // Generate reset token (via AuthIdentityService)
      const resetToken = AuthIdentityService.generateActivationToken();
      const expiresAt = new Date(Date.now() + 1 * 60 * 60 * 1000); // 1 hour

      // Store verification token
      await AuthIdentityService.storeVerificationToken(
        admin.email,
        resetToken,
        expiresAt,
        "PASSWORD_RESET",
        tenantId,
      );

      // Send password reset email
      const resetLink = this.buildPasswordResetLink(
        admin.email,
        resetToken,
        tenantId,
      );

      await AdministratorNotificationService.sendPasswordResetEmail(
        admin,
        resetLink,
      );

      AdministratorOperationLogger.logSuccess("reset_password", {
        tenantId,
        userId,
        email: admin.email,
      });

      return { resetToken, expiresAt };
    } catch (error) {
      AdministratorOperationLogger.logError("reset_password", error as Error, {
        tenantId,
        userId,
      });
      throw error;
    }
  }

  static async activateAdmin(
    email: string,
    token: string,
    password: string,
  ): Promise<boolean> {
    return AdministratorLifecycleService.activate(email, token, password);
  }

  private static buildActivationLink(
    email: string,
    token: string,
    tenantId: string,
  ): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return `${baseUrl}/activate?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`;
  }

  private static buildPasswordResetLink(
    email: string,
    token: string,
    tenantId: string,
  ): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    return `${baseUrl}/reset-password?email=${encodeURIComponent(email)}&token=${token}&tenantId=${tenantId}`;
  }
}
```

## Type Definitions

### administrator-types.ts

```typescript
import {
  ManagementTypes,
  ApplicationTypes,
  DiagnosticTypes,
  DentalTypes,
} from "@healthai/database";

// Base types (union of all user types)
export type Administrator =
  | ApplicationTypes.User
  | DiagnosticTypes.User
  | DentalTypes.User;

// Service input types
export interface CreateAdminData {
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  phone?: string;
  password?: string;
}

export interface CreateAdministratorDto {
  firstName: string;
  lastName: string;
  email: string;
  role?: string;
  phone?: string;
  passwordMethod: "generate" | "manual";
  password?: string;
}

export interface UpdateUserData {
  firstName?: string;
  lastName?: string;
  phone?: string;
  isActive?: boolean;
  role?: string;
}

export interface UserFilters {
  role?: string;
  isActive?: boolean;
}

export interface AdministratorFilters {
  role?: string;
  status?: "active" | "inactive";
}

// Extended types
export interface AdministratorDetails extends Administrator {
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AdministratorResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
  temporaryPassword: string;
  passwordExpiresAt: Date;
}

// Database routing types
export interface DatabaseTarget {
  type: "shared" | "isolated";
  organizationType: string;
  isDental: boolean;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

// Logging types
export interface LogContext {
  tenantId?: string;
  userId?: string;
  email?: string;
  operation?: string;
  errorMessage?: string;
  errorStack?: string;
  duration?: number;
  [key: string]: any;
}

export interface Timer {
  start(): void;
  stop(): number;
  duration(): number;
}
```

## Error Handling Strategy

### Error Types

```typescript
// Custom error classes
export class AdministratorCreationError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "AdministratorCreationError";
  }
}

export class AdministratorNotFoundError extends Error {
  constructor(userId: string) {
    super(`Administrator not found: ${userId}`);
    this.name = "AdministratorNotFoundError";
  }
}

export class InvalidPasswordError extends Error {
  constructor(errors: string[]) {
    super(`Password validation failed: ${errors.join(", ")}`);
    this.name = "InvalidPasswordError";
  }
}

export class InvalidTokenError extends Error {
  constructor() {
    super("Invalid or expired token");
    this.name = "InvalidTokenError";
  }
}
```

### Error Handling Pattern

```typescript
// In each service
try {
  // Operation
  const result = await someOperation();

  // Log success
  AdministratorOperationLogger.logSuccess("operation_name", context, duration);

  return result;
} catch (error) {
  // Log error
  AdministratorOperationLogger.logError("operation_name", error, context);

  // Log to audit system (non-blocking)
  AuditService.logAction("system", "operation_failed", "administrator", id, {
    severity: "error",
    afterState: context,
  }).catch(console.error);

  // Re-throw or handle gracefully
  throw new AdministratorOperationError("Operation failed", context);
}
```

### Graceful Degradation

**Critical Operations** (must succeed):

- Administrator creation (user record + AuthIdentity)
- Password operations (via AuthIdentityService)
- Lifecycle operations (activate/deactivate/delete)

**Non-Critical Operations** (can fail gracefully):

- Email notifications (welcome, password reset)
- Audit logging (background task)

**Pattern**:

```typescript
// Non-critical operation
try {
  await nonCriticalOperation();
} catch (error) {
  AdministratorOperationLogger.logError("operation", error, context);
  // Continue execution - don't throw
}
```

## Testing Strategy

### Unit Tests

Each service will have comprehensive unit tests:

```typescript
// Example: AdministratorCreationService.test.ts
describe("AdministratorCreationService", () => {
  describe("create", () => {
    it("should create administrator with manual password", async () => {
      // Test manual password creation
    });

    it("should create administrator with activation token", async () => {
      // Test activation token generation
    });

    it("should validate email format", async () => {
      // Test email validation
    });

    it("should validate password strength", async () => {
      // Test password validation
    });

    it("should ensure tenant config exists", async () => {
      // Test tenant config check
    });

    it("should determine correct portal", async () => {
      // Test portal determination
    });
  });
});

// Example: administrator-utils.test.ts
describe("administrator-utils", () => {
  describe("determineTargetDatabase", () => {
    it("should route diagnostic center to diagnostic DB", async () => {
      // Test diagnostic routing
    });

    it("should route dental clinic to dental DB", async () => {
      // Test dental routing
    });

    it("should route hospital to application DB", async () => {
      // Test application routing
    });

    it("should handle isolated database", async () => {
      // Test isolated routing
    });
  });

  describe("getUserFromDatabase", () => {
    it("should get user from correct database", async () => {
      // Test user retrieval
    });

    it("should enforce tenant isolation", async () => {
      // Test tenant filtering
    });
  });

  describe("validatePasswordStrength", () => {
    it("should validate strong password", async () => {
      // Test valid password
    });

    it("should reject weak password", async () => {
      // Test invalid password
    });
  });
});
```

### Integration Tests

Test the complete workflow:

```typescript
describe("Administrator Provisioning Integration", () => {
  it("should create administrator with activation token", async () => {
    // Test full creation flow with activation
  });

  it("should create administrator with manual password", async () => {
    // Test full creation flow with password
  });

  it("should activate administrator account", async () => {
    // Test activation flow
  });

  it("should deactivate and reactivate administrator", async () => {
    // Test lifecycle operations
  });

  it("should reset password", async () => {
    // Test password reset flow
  });

  it("should enforce tenant isolation", async () => {
    // Test cross-tenant access is blocked
  });

  it("should handle database routing correctly", async () => {
    // Test routing to correct database
  });
});
```

### Test Coverage Goals

- Unit test coverage: > 90%
- Integration test coverage: > 80%
- Critical paths: 100% coverage

## Performance Considerations

### Optimization Strategies

1. **Parallel Operations** (where safe):

```typescript
// Execute independent operations in parallel
await Promise.all([
  AdministratorNotificationService.sendWelcomeEmail(admin, link),
  AuditService.logAction(
    "system",
    "admin_created",
    "administrator",
    admin.id,
    {},
  ),
]);
```

2. **Database Query Optimization**:

```typescript
// Use select to fetch only needed fields
const tenant = await managementDb.tenant.findUnique({
  where: { id: tenantId },
  select: {
    id: true,
    type: true,
    deploymentModel: true,
    specialties: {
      include: { specialty: true },
    },
  },
});
```

3. **Caching** (where appropriate):

```typescript
// Cache tenant type lookups
const tenantTypeCache = new Map<string, DatabaseTarget>();

export async function determineTargetDatabase(
  tenantId: string,
): Promise<DatabaseTarget> {
  if (tenantTypeCache.has(tenantId)) {
    return tenantTypeCache.get(tenantId)!;
  }

  const target = await fetchTargetDatabase(tenantId);
  tenantTypeCache.set(tenantId, target);
  return target;
}
```

4. **Connection Pooling**:

```typescript
// Reuse database connections for isolated databases
const connectionPool = new Map<string, Client>();
```

### Performance Metrics

- Administrator creation: < 2 seconds
- List administrators: < 500ms
- Get administrator details: < 200ms
- Lifecycle operations: < 500ms
- Password operations: < 1 second

## Migration Strategy

### Phase 1: Create Foundation (Week 1)

**Goal**: Create shared utilities and types without breaking existing code

**Tasks**:

1. Create `administrator-types.ts`
2. Create `administrator-utils.ts` with database routing functions
3. Create `administrator-logger.ts`
4. Write unit tests for utilities
5. Verify all tests pass

**Validation**: All tests pass, existing code unaffected

### Phase 2: Extract Specialized Services (Week 1-2)

**Goal**: Create focused services

**Tasks**:

1. Create `AdministratorCreationService`
2. Create `AdministratorLifecycleService`
3. Create `AdministratorQueryService`
4. Create `AdministratorNotificationService`
5. Write unit tests for each service
6. Verify all tests pass

**Validation**: All tests pass, existing code unaffected

### Phase 3: Create Orchestrator (Week 2)

**Goal**: Create facade service

**Tasks**:

1. Create `AdministratorOrchestratorService`
2. Implement all public methods using specialized services
3. Write integration tests
4. Verify backward compatibility

**Validation**: Integration tests pass, orchestrator works correctly

### Phase 4: Move Tenant Config Logic (Week 2)

**Goal**: Move `ensureTenantConfiguration()` to correct service

**Tasks**:

1. Move method to `TenantConfigService`
2. Rename to `ensureConfigExists()`
3. Update all callers in administrator services
4. Test thoroughly

**Validation**: Tenant config creation still works

### Phase 5: Migration & Cleanup (Week 3)

**Goal**: Switch to new services and deprecate old

**Tasks**:

1. Update imports in API routes to use `AdministratorOrchestratorService`
2. Update imports in other services (e.g., `TenantOrchestratorService`)
3. Mark old service as deprecated
4. Run full test suite
5. Performance testing
6. Remove old service after migration complete

**Validation**: All tests pass, no performance regression

## Rollback Plan

If issues arise during migration:

1. **Immediate**: Revert imports to use old `AdministratorProvisioningService`
2. **Investigate**: Identify issue in new services
3. **Fix**: Correct issue in new services
4. **Test**: Verify fix with comprehensive tests
5. **Re-deploy**: Switch back to new services

## Documentation Updates

### Code Documentation

- JSDoc comments for all public methods
- Inline comments for complex logic
- README.md in administrator/ directory

### Architecture Documentation

- Update service layer documentation
- Update administrator provisioning guide
- Document database routing patterns

## Comparison: Before vs After

### Lines of Code

| Metric              | Before | After       | Change       |
| ------------------- | ------ | ----------- | ------------ |
| Total Lines         | 1,679  | ~950        | -729 (-43%)  |
| Duplicated Code     | ~400   | 0           | -400 (-100%) |
| Average Method Size | ~50    | ~20         | -30 (-60%)   |
| Services            | 1      | 6 + 2 utils | +7           |

### Complexity

| Metric                | Before     | After         | Change   |
| --------------------- | ---------- | ------------- | -------- |
| Cyclomatic Complexity | High (>20) | Low (<10)     | Improved |
| Responsibilities      | 10+        | 1 per service | Improved |
| Dependencies          | Mixed      | Clear         | Improved |

### Maintainability

| Aspect        | Before             | After                            |
| ------------- | ------------------ | -------------------------------- |
| Understanding | Hard (1,679 lines) | Easy (100-200 lines per service) |
| Testing       | Difficult          | Easy                             |
| Modification  | Risky              | Safe                             |
| Extension     | Hard               | Easy                             |

## Success Metrics

1. **Code Quality**
   - Lines of code: 1,679 → ~950 (-43%)
   - Cyclomatic complexity: < 10 per function
   - Duplication: 0%
   - Type coverage: 100%

2. **Test Coverage**
   - Unit tests: > 90%
   - Integration tests: > 80%
   - Critical paths: 100%

3. **Performance**
   - No regression (< 5% variance)
   - Improved maintainability

4. **Maintainability**
   - Clear separation of concerns
   - Easy to understand
   - Easy to test
   - Easy to extend

## Conclusion

This refactoring transforms the monolithic `AdministratorProvisioningService` into a set of focused, single-responsibility services that follow established patterns from the tenant service refactoring. The design prioritizes:

- **Maintainability**: Clear, focused services with single responsibilities
- **Testability**: Small, isolated units that are easy to test
- **Type Safety**: 100% TypeScript coverage with no `any` types
- **Performance**: No regression, potential improvements
- **Backward Compatibility**: Existing code continues to work during migration
- **Leverage Existing Infrastructure**: Use existing services instead of creating new abstractions

Key improvements:

- **43% reduction in code** (1,679 → 950 lines)
- **100% elimination of duplication** (400 lines removed)
- **Correct separation of concerns** (tenant config moved to `TenantConfigService`)
- **Simplified password operations** (delegated to `AuthIdentityService`)
- **Removed unused functionality** (bulk operations not used in codebase)

The phased migration approach minimizes risk while delivering immediate benefits in code quality and maintainability.

---

**Document Version:** 1.0  
**Last Updated:** 2026-02-02  
**Status:** Draft - Ready for Review
