# Design Document: Isolated Tenant Creation Fix

## Overview

This design addresses a critical bug in the tenant creation flow where creating a tenant with an isolated database deployment model fails. The root cause is that the system attempts to seed tenant configuration before the isolated database has been provisioned, causing the configuration seeding step to fail when it tries to connect to a non-existent database.

The fix implements a conditional execution flow based on the deployment model:

- **Isolated tenants**: Provision DB → Run Migrations → Seed Config → Create Subscription → Create Admin
- **Shared tenants**: Seed Config → Create Subscription → Create Admin (no provisioning needed)

This design maintains backward compatibility, follows existing platform patterns, and introduces no breaking changes to the `createTenant()` function signature.

## Architecture

### Current Flow (Broken for Isolated Tenants)

```
createTenant()
  ├─ 1. Create Tenant Record (deploymentModel: 'isolated')
  ├─ 2. Seed Tenant Configuration ❌ FAILS (DB doesn't exist)
  ├─ 3. Create Subscription (never reached)
  ├─ 4. Provision Database (never reached)
  └─ 5. Create Admin User (never reached)
```

### Proposed Flow (Fixed)

#### For Isolated Tenants:

```
createTenant()
  ├─ 1. Create Tenant Record (deploymentModel: 'isolated')
  ├─ 2. Provision Database
  │    ├─ Create PostgreSQL database
  │    ├─ Create database user
  │    ├─ Grant privileges
  │    ├─ Run migrations (correct schema based on tenant type)
  │    └─ Store encrypted connection string
  ├─ 3. Seed Tenant Configuration ✓ (DB now exists)
  ├─ 4. Create Subscription
  └─ 5. Create Admin User
```

#### For Shared Tenants (Unchanged):

```
createTenant()
  ├─ 1. Create Tenant Record (deploymentModel: 'shared')
  ├─ 2. Seed Tenant Configuration ✓ (Shared DB already exists)
  ├─ 3. Create Subscription
  └─ 4. Create Admin User
```

### Key Architectural Decisions

1. **Conditional Flow Based on Deployment Model**: The fix introduces a conditional branch that checks `tenant.deploymentModel` to determine the execution order.

2. **No Code Duplication**: Configuration seeding logic is extracted into a private helper method `seedTenantConfiguration()` that handles both diagnostic centers and hospitals/clinics.

3. **Idempotent Configuration Seeding**: The helper method checks if configuration already exists before creating it, preventing duplicate records and allowing safe retries.

4. **Backward Compatibility**: The function signature of `createTenant()` remains unchanged, and the shared tenant creation flow works exactly as before.

5. **Service Layer Pattern**: The fix continues to use the service layer (DatabaseConfigurationService, DatabaseIsolationService) and avoids direct database access.

## Components and Interfaces

### Modified Component: TenantService

**File**: `packages/services/src/platform/tenant-service.ts`

#### New Private Method: `seedTenantConfiguration()`

```typescript
/**
 * Seed tenant configuration in the appropriate database
 * Handles both diagnostic centers and hospitals/clinics
 * Idempotent: checks if config exists before creating
 *
 * @param tenant - The tenant record
 * @returns Promise<void>
 * @throws Error if configuration seeding fails
 */
private static async seedTenantConfiguration(tenant: Tenant): Promise<void>
```

**Responsibilities**:

- Determine timezone based on tenant country
- Route to correct database based on tenant type (diagnostic vs application)
- Check if configuration already exists (idempotent)
- Create TenantConfig record with essential fields only
- Log success/failure with detailed context

**Implementation Details**:

- Uses `getDiagnosticTenantContext()` for diagnostic centers
- Uses `getTenantContext()` for hospitals/clinics
- Explicitly selects only fields that exist in the database schema
- Handles errors gracefully with detailed logging

#### Modified Method: `createTenant()`

**Changes**:

1. Move configuration seeding logic into `seedTenantConfiguration()` helper
2. Add conditional flow based on `tenant.deploymentModel`
3. For isolated tenants: provision database BEFORE seeding configuration
4. For shared tenants: maintain original order (seed config first)
5. Improve error handling and logging at each step

**Execution Flow**:

```typescript
static async createTenant(
    data: CreateTenantInput,
    performedBy: string,
    initialAdmin?: { email: string; firstName: string; lastName: string }
): Promise<Tenant> {
    // Step 0: Extract auxiliary fields and fetch subscription plan
    // Step 1: Create tenant record
    // Step 2: Audit log for tenant creation
    // Step 3: Trigger automated campaigns

    // CONDITIONAL FLOW BASED ON DEPLOYMENT MODEL
    if (tenant.deploymentModel === 'isolated') {
        // ISOLATED FLOW: Provision DB first, then seed config
        // Step 4a: Provision Database
        // Step 4b: Run Migrations
        // Step 4c: Seed Tenant Configuration
    } else {
        // SHARED FLOW: Seed config first (original behavior)
        // Step 4: Seed Tenant Configuration
    }

    // Step 5: Create subscription (if plan selected)
    // Step 6: Create initial administrator (if provided)

    return tenant
}
```

### Unchanged Components

#### DatabaseConfigurationService

**File**: `packages/services/src/infrastructure/database-configuration-service.ts`

**Used Methods**:

- `provisionNewDatabase(tenantId: string, region?: string)`: Provisions a new isolated database
- Returns `DatabaseProvisioningResult` with success status and config

**No changes required** - this service already handles database provisioning correctly.

#### DatabaseIsolationService

**File**: `packages/services/src/infrastructure/database-isolation-service.ts`

**Used Methods**:

- `provisionDedicatedDatabase(tenantId: string)`: Creates database, user, and grants privileges
- `runMigrationsOnDatabase(connectionString: string, attemptRepair: boolean, organizationType?: string)`: Runs Prisma migrations with correct schema

**No changes required** - this service already handles migrations correctly based on tenant type.

#### Client Factory

**File**: `packages/database/client-factory.ts`

**Used Functions**:

- `getTenantContext(tenantId: string)`: Returns database context for hospitals/clinics
- `getDiagnosticTenantContext(tenantId: string)`: Returns database context for diagnostic centers

**No changes required** - these functions already handle both shared and isolated databases correctly.

## Data Models

### Tenant Model (Management Database)

**Relevant Fields**:

```typescript
{
  id: string;
  name: string;
  type: "diagnostic_center" | "hospital" | "clinic";
  deploymentModel: "shared" | "isolated";
  country: string | null;
  timezone: string | null;
  appointmentDuration: number | null;

  // Database connection fields (for isolated tenants)
  databaseHost: string | null;
  databasePort: number | null;
  databaseName: string | null;
  databaseUsername: string | null;
  databasePassword: string | null; // Encrypted
  databaseSSL: boolean;
  dedicatedDatabaseUrl: string | null; // Encrypted full connection string
}
```

### TenantConfig Model (Application/Diagnostic Database)

**Diagnostic Center Schema**:

```typescript
{
  id: string;
  tenantId: string;
  tenantName: string;
  deploymentModel: string;
  superAdminApiUrl: string;
  superAdminApiKey: string;
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

**Hospital/Clinic Schema**:

```typescript
{
  id: string;
  tenantId: string;
  tenantName: string;
  deploymentModel: string;
  superAdminApiUrl: string;
  superAdminApiKey: string;
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  appointmentDuration: number;
  createdAt: DateTime;
  updatedAt: DateTime;
}
```

**Note**: The schemas differ slightly - diagnostic centers don't have `appointmentDuration`.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property Reflection

After analyzing all acceptance criteria, I've identified several areas of redundancy that need to be consolidated:

**Redundancy Analysis**:

1. **Execution Order Properties (1.1, 1.2, 2.1)**: These all test execution order for different deployment models. Can be combined into a single comprehensive property that validates the correct order for both isolated and shared tenants.

2. **Database Routing Properties (2.2, 2.3, 3.1, 3.2)**: These all test that the correct database context function is called based on tenant type. Can be combined into a single property that validates database routing for all combinations of deployment model and tenant type.

3. **Error Logging Properties (4.1, 4.2, 4.3, 4.4, 9.4)**: These all test error logging behavior with various levels of detail. Can be combined into a single comprehensive property that validates error logging includes all required context.

4. **Success Logging Properties (4.5, 9.1, 9.2, 9.3, 9.5)**: These all test success logging behavior. Can be combined into a single comprehensive property that validates all required logging information is present.

5. **Control Flow Properties (1.3, 5.1, 5.3, 5.5)**: These all test control flow after various steps. Can be combined into a single property that validates the complete control flow for both deployment models.

6. **Migration Properties (5.1, 5.2, 5.4)**: These test migration behavior. Property 5.1 is subsumed by the control flow property. Properties 5.2 and 5.4 can be combined into a single property about migration execution.

**Consolidated Properties**:

- Property 1: Execution order correctness (combines 1.1, 1.2, 2.1)
- Property 2: Database routing correctness (combines 2.2, 2.3, 3.1, 3.2)
- Property 3: Configuration creation success (3.3)
- Property 4: Idempotent configuration seeding (3.5)
- Property 5: Error handling and logging (combines 1.4, 4.1, 4.2, 4.3, 4.4, 5.4, 9.4)
- Property 6: Success logging completeness (combines 4.5, 9.1, 9.2, 9.3, 9.5)
- Property 7: Migration schema selection (5.2)
- Property 8: Tenant record return (1.5)
- Property 9: Function signature compatibility (6.5)
- Property 10: Error message clarity (8.4)

### Correctness Properties

Property 1: Execution Order Correctness
_For any_ tenant creation request, if the deployment model is "isolated", then database provisioning SHALL occur before configuration seeding; if the deployment model is "shared", then configuration seeding SHALL occur without database provisioning, maintaining the original execution order.
**Validates: Requirements 1.1, 1.2, 2.1**

Property 2: Database Routing Correctness
_For any_ tenant creation request, the system SHALL use getDiagnosticTenantContext when the tenant type is "diagnostic_center" and SHALL use getTenantContext when the tenant type is "hospital" or "clinic", regardless of deployment model.
**Validates: Requirements 2.2, 2.3, 3.1, 3.2**

Property 3: Configuration Creation Success
_For any_ tenant with an existing database (either shared or isolated), the system SHALL successfully create a TenantConfig record with all required fields populated correctly.
**Validates: Requirements 3.3**

Property 4: Idempotent Configuration Seeding
_For any_ tenant, if a TenantConfig record already exists for that tenant, the system SHALL skip creation and log a message indicating the configuration already exists.
**Validates: Requirements 3.5**

Property 5: Error Handling and Logging
_For any_ tenant creation request where a step fails (provisioning, migration, or configuration seeding), the system SHALL log the error with full context including tenant ID, tenant type, step name, error details, and severity level, and SHALL continue execution with remaining steps when appropriate.
**Validates: Requirements 1.4, 4.1, 4.2, 4.3, 4.4, 5.4, 9.4**

Property 6: Success Logging Completeness
_For any_ successful tenant creation, the system SHALL log the deployment model, execution path taken (isolated vs shared), start and end timestamps for each major step, and total duration with success status.
**Validates: Requirements 4.5, 9.1, 9.2, 9.3, 9.5**

Property 7: Migration Schema Selection
_For any_ isolated tenant, when running database migrations, the system SHALL use the diagnostic schema for diagnostic centers and the application schema for hospitals/clinics.
**Validates: Requirements 5.2**

Property 8: Tenant Record Return
_For any_ tenant creation request, regardless of whether any non-critical steps fail, the system SHALL return a valid tenant record with all required fields populated.
**Validates: Requirements 1.5**

Property 9: Function Signature Compatibility
_For any_ existing code that calls createTenant(), the function signature SHALL remain unchanged, accepting the same parameters (data, performedBy, initialAdmin) and returning the same type (Promise<Tenant>).
**Validates: Requirements 6.5**

Property 10: Error Message Clarity
_For any_ tenant creation failure, the error message SHALL clearly indicate which step failed (provisioning, migration, configuration seeding, subscription creation, or admin creation) to enable rapid diagnosis.
**Validates: Requirements 8.4**

## Error Handling

### Error Handling Strategy

The fix implements a **graceful degradation** strategy where non-critical failures do not prevent tenant creation:

1. **Critical Errors** (fail tenant creation):
   - Tenant record creation failure
   - Database connection errors during configuration seeding (for shared tenants)

2. **Non-Critical Errors** (log and continue):
   - Database provisioning failure (isolated tenants)
   - Migration failure (isolated tenants)
   - Configuration seeding failure (isolated tenants - can be retried later)
   - Subscription creation failure
   - Admin user creation failure

### Error Logging Requirements

All errors must be logged with the following context:

- **Tenant ID**: The ID of the tenant being created
- **Tenant Type**: diagnostic_center, hospital, or clinic
- **Tenant Name**: The name of the tenant
- **Deployment Model**: shared or isolated
- **Step Name**: The step that failed (e.g., "database_provisioning", "config_seeding")
- **Error Message**: The detailed error message
- **Error Stack**: The full stack trace (for debugging)
- **Timestamp**: When the error occurred
- **Severity**: critical, error, warning, or info

### Error Recovery

For isolated tenants with provisioning or migration failures:

1. The tenant record is created with status "trial" or "active" (based on subscription plan)
2. The error is logged to the audit system with severity "critical"
3. The tenant can be manually repaired using `DatabaseIsolationService.repairProvisioning(tenantId)`
4. Configuration seeding can be retried by calling `seedTenantConfiguration()` directly

### Audit Logging

Critical failures are logged to the audit system:

```typescript
await AuditService.logAction(
  "system",
  "provision_failed",
  "database",
  tenant.id,
  {
    severity: "critical",
    afterState: { error: provisioningResult.error },
  },
);
```

## Testing Strategy

### Dual Testing Approach

The fix requires both unit tests and property-based tests for comprehensive coverage:

**Unit Tests**: Verify specific examples, edge cases, and error conditions

- Specific tenant creation scenarios (isolated diagnostic, isolated hospital, shared diagnostic, shared hospital)
- Error scenarios (provisioning failure, migration failure, config seeding failure)
- Edge cases (existing configuration, missing admin, no subscription plan)

**Property Tests**: Verify universal properties across all inputs

- Execution order correctness for random tenants
- Database routing correctness for random tenant types
- Error handling behavior for random failure scenarios
- Logging completeness for random tenant creation requests

### Property-Based Testing Configuration

**Library**: Use `fast-check` for TypeScript property-based testing

**Configuration**:

- Minimum 100 iterations per property test
- Each test must reference its design document property
- Tag format: `Feature: isolated-tenant-creation-fix, Property {number}: {property_text}`

**Example Property Test**:

```typescript
import fc from "fast-check";

describe("Property 1: Execution Order Correctness", () => {
  it("should provision database before seeding config for isolated tenants", async () => {
    // Feature: isolated-tenant-creation-fix, Property 1: Execution order correctness
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          name: fc.string({ minLength: 1, maxLength: 100 }),
          type: fc.constantFrom("diagnostic_center", "hospital", "clinic"),
          deploymentModel: fc.constant("isolated"),
          country: fc.option(fc.string(), { nil: null }),
        }),
        async (tenantData) => {
          const executionOrder: string[] = [];

          // Mock services to track execution order
          jest
            .spyOn(DatabaseConfigurationService, "provisionNewDatabase")
            .mockImplementation(async () => {
              executionOrder.push("provision");
              return { success: true, config: mockConfig };
            });

          jest
            .spyOn(TenantService as any, "seedTenantConfiguration")
            .mockImplementation(async () => {
              executionOrder.push("seed_config");
            });

          await TenantService.createTenant(tenantData, "test-user");

          // Verify provisioning happened before config seeding
          const provisionIndex = executionOrder.indexOf("provision");
          const seedIndex = executionOrder.indexOf("seed_config");

          expect(provisionIndex).toBeGreaterThanOrEqual(0);
          expect(seedIndex).toBeGreaterThan(provisionIndex);
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Integration Tests Required

1. **Isolated Diagnostic Center Creation**
   - Verify database is provisioned first
   - Verify migrations run with diagnostic schema
   - Verify configuration is seeded to isolated database
   - Verify subscription and admin are created

2. **Isolated Hospital/Clinic Creation**
   - Verify database is provisioned first
   - Verify migrations run with application schema
   - Verify configuration is seeded to isolated database
   - Verify subscription and admin are created

3. **Shared Diagnostic Center Creation** (Regression)
   - Verify configuration is seeded to shared diagnostic database
   - Verify no database provisioning occurs
   - Verify subscription and admin are created

4. **Shared Hospital/Clinic Creation** (Regression)
   - Verify configuration is seeded to shared application database
   - Verify no database provisioning occurs
   - Verify subscription and admin are created

### Error Scenario Tests Required

1. Database provisioning failure for isolated tenant
2. Migration failure for isolated tenant
3. Configuration seeding failure for isolated tenant
4. Configuration seeding failure for shared tenant
5. Subscription creation failure
6. Admin user creation failure

### Test Coverage Goals

- **Line Coverage**: Minimum 90% for modified code
- **Branch Coverage**: Minimum 85% for conditional logic
- **Property Coverage**: 100% of correctness properties tested
- **Integration Coverage**: All 4 tenant creation scenarios tested

## Implementation Notes

### Code Organization

The fix introduces minimal changes to maintain code quality:

1. **New Private Method**: `seedTenantConfiguration(tenant: Tenant): Promise<void>`
   - Extracts configuration seeding logic
   - Handles both diagnostic centers and hospitals/clinics
   - Idempotent (checks if config exists)
   - ~80 lines of code

2. **Modified Method**: `createTenant()`
   - Adds conditional flow based on deployment model
   - Moves configuration seeding into helper method
   - Improves logging at each step
   - ~20 lines of new code, ~60 lines refactored

### TypeScript Types

All code uses proper TypeScript types with no `any` types:

```typescript
// Helper method signature
private static async seedTenantConfiguration(tenant: Tenant): Promise<void>

// Tenant type from Prisma
type Tenant = ManagementTypes.Tenant

// Database context types
type TenantContext = {
  db: ApplicationClient
  management: ManagementClient
  isIsolated: boolean
}

type DiagnosticTenantContext = {
  db: DiagnosticClient
  management: ManagementClient
  isIsolated: boolean
}
```

### JSDoc Comments

The helper method includes comprehensive JSDoc comments:

```typescript
/**
 * Seed tenant configuration in the appropriate database
 * Handles both diagnostic centers and hospitals/clinics
 * Idempotent: checks if config exists before creating
 *
 * This method is called at different points in the tenant creation flow
 * depending on the deployment model:
 * - For ISOLATED tenants: called AFTER database provisioning
 * - For SHARED tenants: called BEFORE database provisioning (no-op)
 *
 * @param tenant - The tenant record with all required fields
 * @returns Promise<void>
 * @throws Error if configuration seeding fails critically
 *
 * @example
 * // For isolated tenant (after provisioning)
 * await this.seedTenantConfiguration(tenant)
 *
 * @example
 * // For shared tenant (before provisioning)
 * await this.seedTenantConfiguration(tenant)
 */
private static async seedTenantConfiguration(tenant: Tenant): Promise<void>
```

### Logging Standards

All logging follows the platform standard format:

```typescript
console.log(`[TENANT SERVICE] Creating new tenant: ${data.name}`);
console.log(`[TENANT SERVICE] Deployment model: ${tenant.deploymentModel}`);
console.log(
  `[TENANT SERVICE] Provisioning isolated database for tenant: ${tenant.id}`,
);
console.log(`[TENANT SERVICE] Seeding tenant configuration for: ${tenant.id}`);
console.error(`[TENANT SERVICE] Failed to provision database:`, error);
```

### Performance Considerations

The fix does not introduce significant performance overhead:

1. **Isolated Tenants**: Adds ~2-5 seconds for database provisioning and migrations (one-time cost)
2. **Shared Tenants**: No performance impact (same execution path)
3. **Configuration Seeding**: Adds ~100ms for idempotency check (negligible)

### Security Considerations

The fix maintains all existing security measures:

1. **Encrypted Credentials**: Database passwords are encrypted using DatabaseEncryptionService
2. **Service Layer**: No direct database access, all operations go through service layer
3. **Audit Logging**: All critical operations are logged to audit system
4. **Error Messages**: Error messages do not expose sensitive information (passwords, connection strings)

### Backward Compatibility

The fix maintains 100% backward compatibility:

1. **Function Signature**: `createTenant()` signature unchanged
2. **Shared Tenant Flow**: Execution order unchanged for shared tenants
3. **Return Type**: Returns same `Tenant` type
4. **Error Handling**: Non-critical errors handled the same way
5. **Database Schema**: No schema changes required

### Deployment Strategy

The fix can be deployed safely with zero downtime:

1. **No Schema Changes**: No database migrations required
2. **No Breaking Changes**: Existing code continues to work
3. **Gradual Rollout**: Can be deployed to staging first, then production
4. **Rollback**: Simple git revert if issues are discovered
5. **Monitoring**: Existing monitoring and alerting continue to work

## Appendix: Detailed Implementation

### Helper Method: seedTenantConfiguration()

```typescript
/**
 * Seed tenant configuration in the appropriate database
 * Handles both diagnostic centers and hospitals/clinics
 * Idempotent: checks if config exists before creating
 */
private static async seedTenantConfiguration(tenant: Tenant): Promise<void> {
    try {
        console.log(`[TENANT SERVICE] Seeding tenant configuration for: ${tenant.id}`)

        // Determine timezone based on country
        let timezone = tenant.timezone || 'UTC'
        const countryUpper = tenant.country?.toUpperCase() || 'USA'

        if (countryUpper === 'INDIA' || countryUpper === 'IN') {
            if (!tenant.timezone) timezone = 'Asia/Kolkata'
        } else if (countryUpper === 'UK' || countryUpper === 'UNITED KINGDOM' || countryUpper === 'GB') {
            if (!tenant.timezone) timezone = 'Europe/London'
        }

        // Route to correct database based on tenant type
        if (tenant.type === 'diagnostic_center') {
            console.log(`[TENANT SERVICE] Provisioning diagnostic center configuration`)
            const { getDiagnosticTenantContext } = await import('@healthai/database')
            const diagnosticContext = await getDiagnosticTenantContext(tenant.id)

            // Check if config already exists (idempotent)
            const existingConfig = await diagnosticContext.db.tenantConfig.findUnique({
                where: { tenantId: tenant.id },
                select: {
                    id: true,
                    tenantId: true,
                    tenantName: true,
                    deploymentModel: true,
                    superAdminApiUrl: true,
                    superAdminApiKey: true,
                    timezone: true,
                    workingHoursStart: true,
                    workingHoursEnd: true,
                    createdAt: true,
                    updatedAt: true
                }
            })

            if (!existingConfig) {
                const configData = {
                    tenantId: tenant.id,
                    tenantName: tenant.name,
                    deploymentModel: tenant.deploymentModel,
                    superAdminApiUrl: ServiceURLs.superAdmin.api,
                    superAdminApiKey: 'encrypted_placeholder',
                    timezone,
                    workingHoursStart: '09:00',
                    workingHoursEnd: '17:00'
                }

                await diagnosticContext.db.tenantConfig.create({
                    data: configData,
                    select: { id: true }
                })

                console.log(`[TENANT SERVICE] Diagnostic center configuration created successfully`)
            } else {
                console.log(`[TENANT SERVICE] Diagnostic center configuration already exists, skipping creation`)
            }
        } else {
            // Hospital/Clinic - use Application DB
            console.log(`[TENANT SERVICE] Provisioning hospital/clinic configuration`)
            const context = await getTenantContext(tenant.id)

            // Check if config already exists (idempotent)
            const existingConfig = await context.db.tenantConfig.findUnique({
                where: { tenantId: tenant.id },
                select: {
                    id: true,
                    tenantId: true,
                    tenantName: true,
                    deploymentModel: true,
                    superAdminApiUrl: true,
                    superAdminApiKey: true,
                    timezone: true,
                    workingHoursStart: true,
                    workingHoursEnd: true,
                    appointmentDuration: true,
                    createdAt: true,
                    updatedAt: true
                }
            })

            if (!existingConfig) {
                const configData = {
                    tenantId: tenant.id,
                    tenantName: tenant.name,
                    deploymentModel: tenant.deploymentModel,
                    superAdminApiUrl: ServiceURLs.superAdmin.api,
                    superAdminApiKey: 'encrypted_placeholder',
                    timezone,
                    workingHoursStart: '09:00',
                    workingHoursEnd: '17:00',
                    appointmentDuration: tenant.appointmentDuration || 30
                }

                await context.db.tenantConfig.create({
                    data: configData,
                    select: { id: true }
                })

                console.log(`[TENANT SERVICE] Tenant configuration created successfully`)
            } else {
                console.log(`[TENANT SERVICE] Tenant configuration already exists, skipping creation`)
            }
        }
    } catch (configError) {
        console.error(`[TENANT SERVICE] Failed to seed tenant configuration:`, configError)
        console.error(`[TENANT SERVICE] Error details:`, JSON.stringify(configError, Object.getOwnPropertyNames(configError)))
        throw configError
    }
}
```

### Modified createTenant() Method (Conditional Flow Section)

```typescript
// CONDITIONAL FLOW BASED ON DEPLOYMENT MODEL
if (tenant.deploymentModel === "isolated") {
  console.log(
    `[TENANT SERVICE] Isolated deployment model detected - provisioning database first`,
  );

  // Step 4a: Provision Database
  console.log(
    `[TENANT SERVICE] Provisioning isolated database for tenant: ${tenant.id}`,
  );
  try {
    const provisioningResult =
      await DatabaseConfigurationService.provisionNewDatabase(tenant.id);

    if (!provisioningResult.success) {
      console.error(
        `[TENANT SERVICE] Database provisioning failed: ${provisioningResult.error}`,
      );
      await AuditService.logAction(
        "system",
        "provision_failed",
        "database",
        tenant.id,
        {
          severity: "critical",
          afterState: { error: provisioningResult.error },
        },
      );
    } else {
      console.log(
        `[TENANT SERVICE] Isolated database provisioned successfully`,
      );

      // Step 4b: Run migrations on the new database
      if (provisioningResult.config) {
        const connectionString =
          DatabaseEncryptionService.buildConnectionString(
            provisioningResult.config,
          );
        const { DatabaseIsolationService } =
          await import("../infrastructure/database-isolation-service");
        await DatabaseIsolationService.runMigrationsOnDatabase(
          connectionString,
          false,
          tenant.type,
        );
      }

      // Step 4c: Seed Tenant Configuration (NOW database exists)
      await this.seedTenantConfiguration(tenant);
    }
  } catch (dbError) {
    console.error(`[TENANT SERVICE] Database provisioning error:`, dbError);
  }
} else {
  console.log(
    `[TENANT SERVICE] Shared deployment model detected - seeding configuration first`,
  );

  // Step 4: Seed Tenant Configuration (shared DB already exists)
  await this.seedTenantConfiguration(tenant);
}
```

## Summary

This design provides a comprehensive solution to the isolated tenant creation bug by:

1. **Reordering execution steps** for isolated tenants to provision the database before seeding configuration
2. **Maintaining backward compatibility** for shared tenants with unchanged execution order
3. **Extracting common logic** into a reusable helper method to avoid code duplication
4. **Implementing idempotent configuration seeding** to allow safe retries
5. **Adding comprehensive error handling** with detailed logging and audit trails
6. **Following platform standards** for TypeScript, error handling, and service layer patterns
7. **Ensuring testability** with clear correctness properties and testing strategy

The fix is minimal, focused, and maintains the existing architecture while solving the critical bug that prevents isolated tenant creation.
