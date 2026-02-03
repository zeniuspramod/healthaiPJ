# Administrator Provisioning Service - Refactoring Analysis

## Current State Analysis

### File Statistics

- **File**: `packages/services/src/platform/administrator-provisioning-service.ts`
- **Lines**: 1,475 lines
- **Status**: Monolithic service with multiple responsibilities

### Problems Identified

#### 1. **Multiple Responsibilities** (Violates Single Responsibility Principle)

The service currently handles:

1. ✅ Administrator creation
2. ✅ Administrator deactivation/reactivation
3. ✅ Password reset
4. ✅ Administrator listing
5. ✅ Administrator details retrieval
6. ❌ **Tenant configuration creation** (`ensureTenantConfiguration`) - **WRONG PLACE**
7. ❌ **Database routing logic** (diagnostic/dental/application) - **DUPLICATED**
8. ✅ Bulk provisioning
9. ✅ Email notifications
10. ✅ Password validation

**Issue**: The service is doing tenant configuration work that belongs in `TenantConfigService`.

#### 2. **Code Duplication**

**Database Routing Logic** (appears in EVERY method):

```typescript
// This pattern is repeated 10+ times:
if (databaseTarget.organizationType === 'diagnostic_center') {
    const { getDiagnosticTenantContext } = await import('@healthai/database')
    const { db } = await getDiagnosticTenantContext(tenantId)
    // ... operation
} else if (databaseTarget.organizationType === 'clinic' && await this.isDentalClinic(tenantId)) {
    const { getDentalTenantContext } = await import('@healthai/database')
    const { db } = await getDentalTenantContext(tenantId)
    // ... operation
} else {
    // Application DB
    const result = await querySharedDb(...)
    // ... operation
}
```

**Repeated in**:

- `createAdministrator()`
- `deactivateAdministrator()`
- `reactivateAdministrator()`
- `resetPassword()`
- `listAdministrators()`
- `getAdministratorDetails()`
- `activateAdmin()`
- `deleteAdministrator()`

**Total Duplication**: ~400 lines of repeated database routing logic

#### 3. **Wrong Responsibilities**

**`ensureTenantConfiguration()` method** (Lines 1502-1679):

- Creates tenant configuration in target database
- This is **tenant configuration work**, not administrator provisioning
- Should be in `TenantConfigService`
- Called during administrator creation as a "self-healing" mechanism

**Why This Is Wrong**:

- Administrator provisioning service shouldn't know about tenant configuration
- Violates separation of concerns
- Makes the service harder to test
- Creates circular dependency risk

#### 4. **Inconsistent Database Access**

**Three Different Patterns**:

1. **Prisma Context** (for diagnostic/dental):

   ```typescript
   const { db } = await getDiagnosticTenantContext(tenantId)
   await db.user.update(...)
   ```

2. **Raw SQL** (for application/shared):

   ```typescript
   const result = await querySharedDb(`UPDATE users ...`, [params]);
   ```

3. **Direct Client** (for isolated):
   ```typescript
   const client = new Client({ connectionString });
   await client.connect();
   await client.query(`UPDATE users ...`, [params]);
   ```

**Issue**: Inconsistent patterns make code harder to maintain and understand.

#### 5. **Missing Abstraction Layer**

The service directly handles:

- Database context determination
- Connection management
- Query execution
- Error handling

**Should have**: A database adapter layer that abstracts these details.

---

## Comparison with Tenant Service Refactoring

### What We Did Right with Tenant Services

#### ✅ **Single Responsibility Services**

| Service                   | Responsibility          | Lines |
| ------------------------- | ----------------------- | ----- |
| TenantCreationService     | Create tenant records   | ~150  |
| TenantProvisioningService | Database provisioning   | ~150  |
| TenantConfigService       | Config seeding          | ~200  |
| TenantSubscriptionService | Subscription management | ~100  |
| TenantQueryService        | Tenant retrieval        | ~100  |
| TenantModificationService | Tenant updates          | ~100  |
| TenantOrchestratorService | Coordinate workflow     | ~250  |

**Total**: ~1,050 lines (vs 1,490 original) with ZERO duplication

#### ✅ **Shared Utilities**

- `tenant-utils.ts` - Common functions
- `tenant-logger.ts` - Structured logging
- `tenant-types.ts` - Type definitions

#### ✅ **Orchestrator Pattern**

`TenantOrchestratorService` acts as a facade:

- Maintains backward compatibility
- Delegates to specialized services
- Coordinates complex workflows
- Handles error recovery

#### ✅ **Zero Code Duplication**

Database routing logic extracted to utilities:

```typescript
// tenant-utils.ts
export async function getDatabaseContext(tenant: Tenant) {
  if (tenant.type === "diagnostic_center") {
    return getDiagnosticTenantContext(tenant.id);
  }
  if (await isDentalClinic(tenant.id)) {
    return getDentalTenantContext(tenant.id);
  }
  return getTenantContext(tenant.id);
}
```

Used once, reused everywhere.

---

## Proposed Refactoring for Administrator Provisioning

### New Service Structure

```
packages/services/src/platform/administrator/
├── administrator-orchestrator.service.ts    # Facade (main entry point)
├── administrator-creation.service.ts        # Create administrators
├── administrator-lifecycle.service.ts       # Activate/deactivate/delete
├── administrator-query.service.ts           # List/get administrators
├── administrator-bulk.service.ts            # Bulk operations
├── administrator-notification.service.ts    # Email notifications
├── administrator-utils.ts                   # Shared utilities + DB routing
├── administrator-logger.ts                  # Structured logging
└── administrator-types.ts                   # Type definitions
```

**Note:** Password operations are handled by `AuthIdentityService` (management DB). Database routing leverages existing infrastructure services (`shared-database-client.ts` for shared database access, `database-configuration-service.ts` for isolated database configuration).

### Service Responsibilities

| Service                              | Responsibility                      | Estimated Lines | Key Methods                                                                                                                      |
| ------------------------------------ | ----------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **AdministratorOrchestratorService** | Coordinate operations, maintain API | ~200            | `createAdministrator()`, `getAdministrator()`, `listAdministrators()`                                                            |
| **AdministratorCreationService**     | Create administrator accounts       | ~150            | `create()`, `validateData()`                                                                                                     |
| **AdministratorLifecycleService**    | Manage admin lifecycle              | ~150            | `activate()`, `deactivate()`, `reactivate()`, `delete()`                                                                         |
| **AdministratorQueryService**        | Retrieve administrators             | ~150            | `findById()`, `findMany()`, `getDetails()`                                                                                       |
| **AdministratorBulkService**         | Bulk operations                     | ~150            | `bulkProvision()`, `parseCSV()`, `validate()`                                                                                    |
| **AdministratorNotificationService** | Email notifications                 | ~100            | `sendWelcome()`, `sendPasswordReset()`                                                                                           |
| **administrator-utils.ts**           | Shared utilities + DB routing       | ~150            | `isDentalClinic()`, `determineTargetDatabase()`, `getUserFromDatabase()`, `updateUserInDatabase()`, `validatePasswordStrength()` |
| **administrator-logger.ts**          | Structured logging                  | ~50             | `logStep()`, `logError()`, `logSuccess()`                                                                                        |

**Total**: ~1,100 lines (vs 1,679 original) with ZERO duplication

**Key Changes from Original Analysis:**

- **Removed** `AdministratorPasswordService` - Password operations handled by `AuthIdentityService`
- **Removed** `AdministratorDatabaseAdapter` - Database routing in utility functions using existing infrastructure services
- **Reduced** total services from 10 to 6 specialized services + 2 utility modules

---

## Key Improvements

### 1. **Extract Database Routing Utilities**

**Before** (repeated 10+ times):

```typescript
if (databaseTarget.organizationType === 'diagnostic_center') {
    const { getDiagnosticTenantContext } = await import('@healthai/database')
    const { db } = await getDiagnosticTenantContext(tenantId)
    const user = await db.user.update(...)
} else if (databaseTarget.organizationType === 'clinic' && await this.isDentalClinic(tenantId)) {
    const { getDentalTenantContext } = await import('@healthai/database')
    const { db } = await getDentalTenantContext(tenantId)
    const user = await db.user.update(...)
} else {
    const result = await querySharedDb(`UPDATE users ...`, [params])
}
```

**After** (used once in utilities):

```typescript
// administrator-utils.ts
import {
  getDiagnosticTenantContext,
  getDentalTenantContext,
  getTenantContext,
} from "@healthai/database";
import { querySharedDb } from "../../infrastructure/shared-database-client";
import { DatabaseConfigurationService } from "../../infrastructure/database-configuration-service";
import { Client } from "pg";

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
 */
export async function getUserFromDatabase(
  tenantId: string,
  userId: string,
): Promise<User | null> {
  const target = await determineTargetDatabase(tenantId);

  // Isolated database
  if (target.type === "isolated") {
    const config =
      await DatabaseConfigurationService.getConfiguration(tenantId);
    if (!config) {
      throw new Error("Isolated database configuration not found");
    }

    const connectionString =
      DatabaseEncryptionService.buildConnectionString(config);
    const client = new Client({ connectionString });

    try {
      await client.connect();
      const result = await client.query(
        'SELECT * FROM users WHERE id = $1 AND "tenantId" = $2',
        [userId, tenantId],
      );
      await client.end();
      return result.rows[0] || null;
    } catch (error) {
      await client.end();
      throw error;
    }
  }

  // Diagnostic center
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    });
  }

  // Dental clinic
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.findUnique({
      where: { id: userId, tenantId },
    });
  }

  // Application database (hospital/clinic/practice)
  const { db } = await getTenantContext(tenantId);
  return db.user.findUnique({
    where: { id: userId, tenantId },
  });
}

/**
 * Update user in appropriate database
 */
export async function updateUserInDatabase(
  tenantId: string,
  userId: string,
  data: UpdateUserData,
): Promise<User> {
  const target = await determineTargetDatabase(tenantId);

  // Isolated database
  if (target.type === "isolated") {
    const config =
      await DatabaseConfigurationService.getConfiguration(tenantId);
    if (!config) {
      throw new Error("Isolated database configuration not found");
    }

    const connectionString =
      DatabaseEncryptionService.buildConnectionString(config);
    const client = new Client({ connectionString });

    try {
      await client.connect();
      const fields = Object.keys(data)
        .map((key, i) => `"${key}" = $${i + 3}`)
        .join(", ");
      const values = Object.values(data);
      const result = await client.query(
        `UPDATE users SET ${fields}, "updatedAt" = NOW() WHERE id = $1 AND "tenantId" = $2 RETURNING *`,
        [userId, tenantId, ...values],
      );
      await client.end();
      return result.rows[0];
    } catch (error) {
      await client.end();
      throw error;
    }
  }

  // Diagnostic center
  if (target.organizationType === "diagnostic_center") {
    const { db } = await getDiagnosticTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    });
  }

  // Dental clinic
  if (target.isDental) {
    const { db } = await getDentalTenantContext(tenantId);
    return db.user.update({
      where: { id: userId, tenantId },
      data,
    });
  }

  // Application database (hospital/clinic/practice)
  const { db } = await getTenantContext(tenantId);
  return db.user.update({
    where: { id: userId, tenantId },
    data,
  });
}
```

**Usage** (in any service):

```typescript
// Simple, clean, no duplication
const user = await updateUserInDatabase(tenantId, userId, { isActive: false });
```

### 2. **Remove Tenant Configuration Logic**

**Move `ensureTenantConfiguration()` to `TenantConfigService`**:

```typescript
// TenantConfigService (where it belongs)
export class TenantConfigService {
  /**
   * Ensure tenant configuration exists (self-healing)
   * Called before operations that require tenant config
   */
  static async ensureConfigExists(tenantId: string): Promise<void> {
    const tenant = await managementDb.tenant.findUnique({
      where: { id: tenantId },
      include: { specialties: { include: { specialty: true } } },
    });

    if (!tenant) {
      throw new Error(`Tenant not found: ${tenantId}`);
    }

    // Check if config exists
    const exists = await this.getExistingConfig(tenantId, tenant);

    if (!exists) {
      // Create config
      await this.seedConfig(tenantId, tenant);
    }
  }
}
```

**Usage in Administrator Creation**:

```typescript
// AdministratorCreationService
static async create(tenantId: string, data: CreateAdminData): Promise<Admin> {
  // Ensure tenant config exists (self-healing)
  await TenantConfigService.ensureConfigExists(tenantId)

  // Create administrator
  const result = await UserCreationService.createUser({
    email: data.email,
    // ...
  })

  return result
}
```

### 3. **Simplify Administrator Creation**

**Before** (in monolithic service):

```typescript
static async createAdministrator(
  tenantId: string,
  adminData: CreateAdministratorDto
): Promise<AdministratorResult> {
  // 1. Validate password (if manual)
  // 2. Generate password/token
  // 3. Get tenant type
  // 4. Ensure tenant config exists (WRONG PLACE)
  // 5. Call UserCreationService
  // 6. Send welcome email
  // 7. Store verification token
  // 8. Return result
}
```

**After** (in specialized services):

```typescript
// AdministratorCreationService
static async create(
  tenantId: string,
  data: CreateAdminData
): Promise<Admin> {
  // 1. Validate data
  await this.validateData(data)

  // 2. Ensure tenant config exists
  await TenantConfigService.ensureConfigExists(tenantId)

  // 3. Create user (delegates to UserCreationService which handles both AuthIdentity and profile)
  const user = await UserCreationService.createUser({
    email: data.email,
    firstName: data.firstName,
    lastName: data.lastName,
    role: data.role || 'admin',
    tenantId,
    portal: await this.determinePortal(tenantId),
    phone: data.phone,
    password: data.password // Optional - if provided, UserCreationService passes to AuthIdentityService
  })

  return user
}

// AdministratorNotificationService
static async sendWelcomeEmail(
  admin: Admin,
  activationLink: string
): Promise<void> {
  const tenant = await managementDb.tenant.findUnique({
    where: { id: admin.tenantId }
  })

  await sendTenantAdminWelcomeEmail(admin.tenantId, admin.email, {
    email: admin.email,
    activationLink,
    tenantName: tenant!.name
  })
}

// AdministratorOrchestratorService (coordinates)
static async createAdministrator(
  tenantId: string,
  data: CreateAdminData
): Promise<AdministratorResult> {
  // 1. Create administrator (includes AuthIdentity creation via UserCreationService)
  const admin = await AdministratorCreationService.create(tenantId, data)

  // 2. Setup password/activation token (via AuthIdentityService)
  let activationToken: string | undefined
  let expiresAt: Date | undefined

  if (!data.password) {
    // Generate activation token
    activationToken = AuthIdentityService.generateActivationToken()
    expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Store verification token
    await AuthIdentityService.storeVerificationToken(
      admin.email,
      activationToken,
      expiresAt,
      'ACTIVATION',
      tenantId
    )
  }

  // 3. Send welcome email (if activation)
  if (activationToken) {
    const activationLink = this.buildActivationLink(
      admin.email,
      activationToken,
      tenantId
    )

    await AdministratorNotificationService.sendWelcomeEmail(
      admin,
      activationLink
    )
  }

  return {
    user: {
      id: admin.id,
      name: `${admin.firstName} ${admin.lastName}`,
      email: admin.email,
      role: admin.role
    },
    temporaryPassword: activationToken || '',
    passwordExpiresAt: expiresAt!
  }
}
```

### 4. **Consistent Database Access**

**All database operations go through utility functions**:

```typescript
// AdministratorLifecycleService
static async deactivate(tenantId: string, userId: string): Promise<void> {
  // Simple, clean, no database routing logic
  const user = await updateUserInDatabase(
    tenantId,
    userId,
    { isActive: false }
  )

  // Sync with AuthIdentity
  await AuthIdentityService.updateIdentity(user.email, { isActive: false })

  AdministratorOperationLogger.logSuccess('deactivate', {
    tenantId,
    userId
  })
}

static async reactivate(tenantId: string, userId: string): Promise<void> {
  const user = await updateUserInDatabase(
    tenantId,
    userId,
    { isActive: true }
  )

  await AuthIdentityService.updateIdentity(user.email, { isActive: true })

  AdministratorOperationLogger.logSuccess('reactivate', {
    tenantId,
    userId
  })
}
```

---

## Migration Strategy

### Phase 1: Create Foundation (Week 1)

**Goal**: Create shared utilities and types without breaking existing code

**Tasks**:

1. Create `administrator-types.ts`
2. Create `administrator-utils.ts`
3. Create `administrator-logger.ts`
4. Create `administrator-database-adapter.ts`
5. Write unit tests for utilities

**Validation**: All tests pass, existing code unaffected

### Phase 2: Extract Specialized Services (Week 1-2)

**Goal**: Create focused services

**Tasks**:

1. Create `AdministratorCreationService`
2. Create `AdministratorLifecycleService`
3. Create `AdministratorPasswordService`
4. Create `AdministratorQueryService`
5. Create `AdministratorBulkService`
6. Create `AdministratorNotificationService`
7. Write unit tests for each service

**Validation**: All tests pass, existing code unaffected

### Phase 3: Create Orchestrator (Week 2)

**Goal**: Create facade service

**Tasks**:

1. Create `AdministratorOrchestratorService`
2. Implement all public methods using specialized services
3. Write integration tests

**Validation**: Integration tests pass, orchestrator works correctly

### Phase 4: Move Tenant Config Logic (Week 2)

**Goal**: Move `ensureTenantConfiguration()` to correct service

**Tasks**:

1. Move method to `TenantConfigService`
2. Rename to `ensureConfigExists()`
3. Update all callers
4. Test thoroughly

**Validation**: Tenant config creation still works

### Phase 5: Migration & Cleanup (Week 3)

**Goal**: Switch to new services and deprecate old

**Tasks**:

1. Update imports to use `AdministratorOrchestratorService`
2. Mark old service as deprecated
3. Run full test suite
4. Performance testing
5. Remove old service after migration complete

**Validation**: All tests pass, no performance regression

---

## Benefits of Refactoring

### 1. **Maintainability**

- Each service has ONE clear purpose
- Easy to understand and modify
- Changes are isolated to specific services

### 2. **Testability**

- Small, focused methods
- Easy to mock dependencies
- Better test coverage

### 3. **Code Quality**

- Zero duplication (400+ lines eliminated)
- Consistent patterns
- Type-safe

### 4. **Performance**

- No regression
- Potential improvements from better abstraction

### 5. **Extensibility**

- Easy to add new features
- Clear where new code belongs
- Minimal impact on existing code

---

## Comparison: Before vs After

### Lines of Code

| Metric              | Before | After  | Change       |
| ------------------- | ------ | ------ | ------------ |
| Total Lines         | 1,475  | ~1,200 | -275 (-19%)  |
| Duplicated Code     | ~400   | 0      | -400 (-100%) |
| Average Method Size | ~50    | ~20    | -30 (-60%)   |
| Services            | 1      | 10     | +9           |

### Complexity

| Metric                | Before     | After         | Change   |
| --------------------- | ---------- | ------------- | -------- |
| Cyclomatic Complexity | High (>20) | Low (<10)     | Improved |
| Responsibilities      | 10         | 1 per service | Improved |
| Dependencies          | Mixed      | Clear         | Improved |

### Maintainability

| Aspect        | Before             | After                            |
| ------------- | ------------------ | -------------------------------- |
| Understanding | Hard (1,475 lines) | Easy (100-200 lines per service) |
| Testing       | Difficult          | Easy                             |
| Modification  | Risky              | Safe                             |
| Extension     | Hard               | Easy                             |

---

## Conclusion

The administrator provisioning service suffers from the same issues we successfully solved in the tenant service refactoring:

1. **Multiple responsibilities** → Split into focused services
2. **Code duplication** → Extract to shared utilities
3. **Wrong responsibilities** → Move tenant config to correct service
4. **Inconsistent patterns** → Use database adapter abstraction

By applying the same refactoring pattern we used for tenant services, we can:

- Reduce code by 19% (275 lines)
- Eliminate 100% of duplication (400 lines)
- Improve maintainability significantly
- Make testing easier
- Enable future extensions

The refactoring follows proven patterns and maintains backward compatibility throughout the migration.
