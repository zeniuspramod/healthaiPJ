# Tenant Service Refactoring - Design Document

## Overview

This design document outlines the refactoring of the monolithic `TenantService` (1490 lines) into a set of focused, single-responsibility services following the established patterns in the codebase (lab-order, imaging-order) and the `service-template.ts` standard.

## Design Principles

1. **Single Responsibility Principle**: Each service has ONE clear purpose
2. **DRY (Don't Repeat Yourself)**: Zero code duplication
3. **Service Template Compliance**: All services follow `service-template.ts`
4. **Orchestrator Pattern**: Facade service delegates to specialized services
5. **Type Safety**: 100% TypeScript, no `any` types
6. **Testability**: Small, focused methods that are easy to test
7. **Backward Compatibility**: Existing code continues to work during migration

## Architecture Overview

### Service Structure

```
packages/services/src/platform/tenant/
├── tenant-orchestrator.service.ts      # Facade (main entry point)
├── tenant-creation.service.ts          # Tenant record creation
├── tenant-provisioning.service.ts      # Database provisioning
├── tenant-config.service.ts            # Config seeding (all types)
├── tenant-subscription.service.ts      # Subscription management
├── tenant-query.service.ts             # Tenant retrieval
├── tenant-modification.service.ts      # Tenant updates
├── tenant-utils.ts                     # Shared utilities
├── tenant-logger.ts                    # Structured logging
└── tenant-types.ts                     # Type definitions
```

### Service Responsibilities

| Service                   | Responsibility                    | Lines | Dependencies                 |
| ------------------------- | --------------------------------- | ----- | ---------------------------- |
| TenantOrchestratorService | Coordinate workflow, maintain API | ~250  | All services                 |
| TenantCreationService     | Create tenant records             | ~150  | managementDb, utils          |
| TenantProvisioningService | Database provisioning             | ~150  | DatabaseConfigurationService |
| TenantConfigService       | Config seeding (all types)        | ~200  | Database contexts            |
| TenantSubscriptionService | Subscription management           | ~100  | managementDb, LicenseService |
| TenantQueryService        | Tenant retrieval                  | ~100  | managementDb                 |
| TenantModificationService | Tenant updates                    | ~100  | managementDb, AuditService   |
| tenant-utils.ts           | Shared utilities                  | ~100  | -                            |
| tenant-logger.ts          | Structured logging                | ~50   | AuditService                 |

**Total**: ~1200 lines (vs 1490 original) with better organization and zero duplication

## Detailed Service Designs

### 1. TenantConfigService

**Purpose**: Handle tenant configuration seeding across all tenant types

**Key Design Decision**: Single service for all types (not separate builders)

- Frontend sends same fields for all tenant types
- Service intelligently routes based on `tenant.type` and `tenant.specialties`
- No code duplication between types

**Methods**:

```typescript
class TenantConfigService {
  // Main operations
  static async seedConfig(tenantId: string, tenant: Tenant): Promise<void>;
  static async getExistingConfig(
    tenantId: string,
    tenant: Tenant,
  ): Promise<Config | null>;
  static async validateConfigData(tenant: Tenant): ValidationResult;

  // Private helpers
  private static buildConfigData(tenant: Tenant, timezone: string): ConfigData;
  private static getDatabaseContext(tenant: Tenant): Promise<DatabaseContext>;
  private static determineTimezone(tenant: Tenant): string;
  private static isDentalClinic(tenant: Tenant): boolean;
  private static mapRegion(country: string): string;
}
```

**Logic Flow**:

```
seedConfig(tenantId, tenant)
  ↓
1. Determine timezone from country
  ↓
2. Build config data (single method for all types)
   - Base fields (common to all)
   - Type-specific fields (diagnostic/application/dental)
  ↓
3. Get database context
   - diagnostic_center → getDiagnosticTenantContext
   - clinic + Dental specialty → getDentalTenantContext
   - clinic/hospital/practice → getTenantContext
  ↓
4. Check existing config (idempotent)
  ↓
5. Create config if not exists
```

**Config Data Structure**:

```typescript
// Base fields (all types)
{
  tenantId: string;
  tenantName: string;
  deploymentModel: string;
  superAdminApiUrl: string;
  superAdminApiKey: string;
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  phone: string;
  email: string;
}

// + Diagnostic-specific (optional address)
{
  legalName: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

// + Application-specific (no address)
{
  appointmentDuration: number;
}

// + Dental-specific (required address + regional)
{
  addressLine1: string; // required
  addressLine2: string | null;
  city: string; // required
  state: string; // required
  postalCode: string; // required
  country: string;
  region: string;
  currency: string;
  language: string;
  appointmentDuration: number;
}
```

### 2. TenantCreationService

**Purpose**: Create tenant records in management database

**Methods**:

```typescript
class TenantCreationService {
  // Main operations
  static async create(
    data: CreateTenantInput,
    performedBy: string,
  ): Promise<Tenant>;

  // Helper operations
  static async derivePropertiesFromPlan(
    subscriptionPlanId: string,
  ): Promise<TenantProperties>;

  // Private helpers
  private static getPlanUserLimit(planType: string): number;
  private static getPlanStorageLimit(planType: string): number;
}
```

**Logic Flow**:

```
create(data, performedBy)
  ↓
1. Extract auxiliary fields (specialtyIds, subscriptionPlanId, etc.)
  ↓
2. Derive properties from subscription plan (if provided)
   - status (trial/active)
   - maxUsers
   - storageQuotaMB
  ↓
3. Create tenant record with relations
   - specialties (connect)
   - integrationAssignments (create)
  ↓
4. Log audit action
  ↓
5. Trigger campaign events (non-blocking)
  ↓
6. Return created tenant
```

### 3. TenantProvisioningService

**Purpose**: Handle database provisioning for isolated tenants

**Methods**:

```typescript
class TenantProvisioningService {
  // Main operations
  static async provisionDatabase(tenant: Tenant): Promise<ProvisioningResult>;
  static async runMigrations(
    tenant: Tenant,
    connectionString: string,
  ): Promise<void>;

  // Helper operations
  static async determineSchema(tenant: Tenant): Promise<SchemaType>;

  // Private helpers
  private static async detectSpecialty(
    tenantId: string,
  ): Promise<string | undefined>;
}
```

**Logic Flow**:

```
provisionDatabase(tenant)
  ↓
1. Call DatabaseConfigurationService.provisionNewDatabase(tenantId)
  ↓
2. If successful, run migrations
   a. Determine schema type (diagnostic/application/dental)
   b. Build connection string
   c. Run migrations with correct schema
  ↓
3. Return provisioning result
```

**Schema Determination**:

```typescript
determineSchema(tenant: Tenant): SchemaType {
  if (tenant.type === 'diagnostic_center') {
    return 'diagnostic'
  }

  if (tenant.type === 'clinic') {
    const specialty = await detectSpecialty(tenant.id)
    if (specialty === 'Dental') {
      return 'dental'
    }
  }

  return 'application'
}
```

### 4. TenantSubscriptionService

**Purpose**: Manage tenant subscriptions and licenses

**Methods**:

```typescript
class TenantSubscriptionService {
  // Main operations
  static async createSubscription(
    tenantId: string,
    plan: SubscriptionPlan,
  ): Promise<Subscription>;

  static async createLicenseAssignments(
    subscriptionId: string,
    licenses: PlanLicense[],
  ): Promise<void>;

  static async refreshLicenseCache(tenantId: string): Promise<void>;

  // Private helpers
  private static calculateEndDate(startDate: Date, billingCycle: string): Date;
}
```

**Logic Flow**:

```
createSubscription(tenantId, plan)
  ↓
1. Calculate subscription dates
   - startDate = now
   - endDate = based on billingCycle
  ↓
2. Create subscription record
  ↓
3. Create license assignments from plan
  ↓
4. Refresh license cache (non-blocking)
  ↓
5. Return subscription
```

### 5. TenantQueryService

**Purpose**: Retrieve tenant records

**Methods**:

```typescript
class TenantQueryService {
  // Main operations
  static async findById(id: string): Promise<TenantWithDetails | null>;
  static async findBySubdomain(subdomain: string): Promise<Tenant | null>;
  static async findMany(filters: TenantFilters): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }>;

  // Private helpers
  private static buildWhereClause(filters: TenantFilters): any;
}
```

**Filters**:

```typescript
interface TenantFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  type?: string;
}
```

### 6. TenantModificationService

**Purpose**: Update tenant records

**Methods**:

```typescript
class TenantModificationService {
  // Main operations
  static async update(
    id: string,
    data: UpdateTenantInput,
    performedBy: string,
  ): Promise<Tenant>;

  static async updateStatus(
    tenantId: string,
    status: TenantStatus,
    reason?: string,
    performedBy?: string,
  ): Promise<Tenant>;

  static async delete(id: string, performedBy: string): Promise<Tenant>;

  // Private helpers
  private static validateStatusTransition(
    currentStatus: string,
    newStatus: string,
  ): void;
}
```

**Status Transitions**:

```typescript
const validTransitions = {
  trial: ["active", "suspended", "deactivated"],
  active: ["suspended", "deactivated"],
  suspended: ["active", "deactivated"],
  deactivated: ["active"],
};
```

### 7. TenantOrchestratorService (Facade)

**Purpose**: Coordinate tenant operations and maintain backward compatibility

**Methods**:

```typescript
class TenantOrchestratorService {
  // Main entry point
  static async createTenant(
    data: CreateTenantInput,
    performedBy: string,
    initialAdmin?: AdminData,
  ): Promise<Tenant>;

  // Delegate to query service
  static async getTenant(id: string): Promise<TenantWithDetails | null>;
  static async getTenantBySubdomain(subdomain: string): Promise<Tenant | null>;
  static async listTenants(params: TenantFilters): Promise<{
    tenants: TenantWithDetails[];
    total: number;
  }>;

  // Delegate to modification service
  static async updateTenant(
    id: string,
    data: UpdateTenantInput,
    performedBy: string,
  ): Promise<Tenant>;

  static async updateTenantStatus(
    tenantId: string,
    status: TenantStatus,
    reason?: string,
    performedBy?: string,
  ): Promise<Tenant>;

  static async deleteTenant(id: string, performedBy: string): Promise<Tenant>;

  static async updateTenantSettings(
    tenantId: string,
    settings: any,
    performedBy: string,
  ): Promise<void>;
}
```

**createTenant Flow**:

```
createTenant(data, performedBy, initialAdmin)
  ↓
1. TenantCreationService.create(data, performedBy)
   → Creates tenant record
  ↓
2. Branch based on deploymentModel

   IF isolated:
     a. TenantProvisioningService.provisionDatabase(tenant)
        → Provisions database
     b. TenantProvisioningService.runMigrations(tenant, connectionString)
        → Runs migrations
     c. TenantConfigService.seedConfig(tenant.id, tenant)
        → Seeds config

   IF shared:
     a. TenantConfigService.seedConfig(tenant.id, tenant)
        → Seeds config (shared DB already exists)
  ↓
3. IF subscriptionPlan:
     TenantSubscriptionService.createSubscription(tenant.id, plan)
     → Creates subscription
  ↓
4. IF initialAdmin:
     AdministratorProvisioningService.createAdministrator(tenant.id, admin)
     → Creates admin user
  ↓
5. Log success with duration
  ↓
6. Return tenant
```

### 8. Utility Modules

#### tenant-utils.ts

**Purpose**: Shared utility functions

```typescript
// Order number generation
export function generateOrderNumber(): string;

// Amount calculations
export function calculateGST(amount: number, rate: number): number;
export function calculateNetAmount(total: number, gst: number): number;

// Timezone utilities
export function determineTimezone(country: string): string;
export function mapRegion(country: string): string;

// Validation utilities
export function validateEmail(email: string): boolean;
export function validatePhone(phone: string): boolean;
```

#### tenant-logger.ts

**Purpose**: Structured logging with consistent format

```typescript
export class TenantOperationLogger {
  static logStep(step: string, context: LogContext): void;
  static logError(step: string, error: Error, context: LogContext): void;
  static logSuccess(
    operation: string,
    context: LogContext,
    duration: number,
  ): void;
  static createTimer(): Timer;
}

interface LogContext {
  tenantId?: string;
  tenantName?: string;
  tenantType?: string;
  deploymentModel?: string;
  [key: string]: any;
}

interface Timer {
  start(): void;
  stop(): number;
  duration(): number;
}
```

**Log Format**:

```typescript
// Step log
[TENANT SERVICE] [2026-02-02T10:00:00.000Z] [INFO] Step: database_provisioning
Context: { tenantId: 'xxx', tenantName: 'Hospital A', ... }

// Error log
[TENANT SERVICE] [2026-02-02T10:00:00.000Z] [ERROR] Step: config_seeding
Error: Config creation failed
Context: { tenantId: 'xxx', errorMessage: '...', errorStack: '...' }

// Success log
[TENANT SERVICE] [2026-02-02T10:00:00.000Z] [SUCCESS] Operation: tenant_creation
Duration: 2500ms
Context: { tenantId: 'xxx', tenantName: 'Hospital A' }
```

## Type Definitions

### tenant-types.ts

```typescript
import { ManagementTypes } from "@healthai/database";

// Base types from Prisma
export type Tenant = ManagementTypes.Tenant;
export type CreateTenantInput = ManagementTypes.Prisma.TenantCreateInput;
export type UpdateTenantInput = ManagementTypes.Prisma.TenantUpdateInput;

// Extended types
export interface TenantWithDetails extends Tenant {
  _count?: {
    childTenants?: number;
    users?: number;
    patients?: number;
  };
  specialties?: Array<{
    specialty: {
      id: string;
      name: string;
    };
  }>;
}

// Service input types
export interface CreateTenantData extends CreateTenantInput {
  specialtyIds?: string[];
  subscriptionPlanId?: string;
  integrationTemplateIds?: string[];
  administrators?: AdminData[];
}

export interface AdminData {
  email: string;
  firstName: string;
  lastName: string;
}

export interface TenantProperties {
  status: "trial" | "active" | "suspended" | "deactivated";
  maxUsers: number;
  storageQuotaMB: number;
}

export interface TenantFilters {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  type?: string;
}

// Config types
export interface BaseConfigData {
  tenantId: string;
  tenantName: string;
  deploymentModel: string;
  superAdminApiUrl: string;
  superAdminApiKey: string;
  timezone: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  phone: string | null;
  email: string | null;
}

export interface DiagnosticConfigData extends BaseConfigData {
  legalName: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
}

export interface ApplicationConfigData extends BaseConfigData {
  appointmentDuration: number;
}

export interface DentalConfigData extends BaseConfigData {
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  region: string;
  currency: string;
  language: string;
  appointmentDuration: number;
}

export type ConfigData =
  | DiagnosticConfigData
  | ApplicationConfigData
  | DentalConfigData;

// Provisioning types
export interface ProvisioningResult {
  success: boolean;
  error?: string;
  config?: DatabaseConfig;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export type SchemaType = "diagnostic" | "application" | "dental";

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
}

// Logging types
export interface LogContext {
  tenantId?: string;
  tenantName?: string;
  tenantType?: string;
  deploymentModel?: string;
  step?: string;
  errorMessage?: string;
  errorStack?: string;
  duration?: number;
  timestamp?: string;
  [key: string]: any;
}
```

## Error Handling Strategy

### Error Types

```typescript
// Custom error classes
export class TenantCreationError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantCreationError";
  }
}

export class TenantProvisioningError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantProvisioningError";
  }
}

export class TenantConfigError extends Error {
  constructor(
    message: string,
    public context: LogContext,
  ) {
    super(message);
    this.name = "TenantConfigError";
  }
}

export class TenantNotFoundError extends Error {
  constructor(tenantId: string) {
    super(`Tenant not found: ${tenantId}`);
    this.name = "TenantNotFoundError";
  }
}

export class InvalidStatusTransitionError extends Error {
  constructor(from: string, to: string) {
    super(`Invalid status transition from ${from} to ${to}`);
    this.name = "InvalidStatusTransitionError";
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
  TenantOperationLogger.logSuccess("operation_name", context, duration);

  return result;
} catch (error) {
  // Log error
  TenantOperationLogger.logError("operation_name", error, context);

  // Log to audit system (non-blocking)
  AuditService.logAction("system", "operation_failed", "resource", id, {
    severity: "error",
    afterState: context,
  }).catch(console.error);

  // Re-throw or handle gracefully
  throw new TenantOperationError("Operation failed", context);
}
```

### Graceful Degradation

**Critical Operations** (must succeed):

- Tenant record creation
- Database provisioning (for isolated)

**Non-Critical Operations** (can fail gracefully):

- Config seeding (can be retried)
- Subscription creation (can be added later)
- Admin creation (can be added later)
- Campaign triggers (background task)
- License cache refresh (background task)

**Pattern**:

```typescript
// Non-critical operation
try {
  await nonCriticalOperation();
} catch (error) {
  TenantOperationLogger.logError("operation", error, context);
  // Continue execution - don't throw
}
```

## Testing Strategy

### Unit Tests

Each service will have comprehensive unit tests:

```typescript
// Example: TenantConfigService.test.ts
describe("TenantConfigService", () => {
  describe("seedConfig", () => {
    it("should create config for diagnostic center", async () => {
      // Test diagnostic config creation
    });

    it("should create config for dental clinic", async () => {
      // Test dental config creation
    });

    it("should create config for hospital", async () => {
      // Test application config creation
    });

    it("should be idempotent (skip if exists)", async () => {
      // Test idempotency
    });

    it("should handle missing optional fields", async () => {
      // Test with minimal data
    });
  });

  describe("buildConfigData", () => {
    it("should include base fields for all types", async () => {
      // Test common fields
    });

    it("should include address for diagnostic", async () => {
      // Test diagnostic-specific fields
    });

    it("should include regional settings for dental", async () => {
      // Test dental-specific fields
    });
  });
});
```

### Integration Tests

Test the complete workflow:

```typescript
describe("Tenant Creation Integration", () => {
  it("should create isolated diagnostic center", async () => {
    // Test full isolated flow
  });

  it("should create shared hospital", async () => {
    // Test full shared flow
  });

  it("should create dental clinic with correct schema", async () => {
    // Test dental detection and routing
  });

  it("should handle provisioning failure gracefully", async () => {
    // Test error handling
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
  TenantConfigService.seedConfig(tenantId, tenant),
  CampaignTriggerService.fireEvent("TENANT_CREATED", tenant),
]);
```

2. **Database Query Optimization**:

```typescript
// Use select to fetch only needed fields
const tenant = await managementDb.tenant.findUnique({
  where: { id },
  select: {
    id: true,
    name: true,
    type: true,
    // Only fields we need
  },
});
```

3. **Caching** (where appropriate):

```typescript
// Cache subscription plan lookups
const planCache = new Map<string, SubscriptionPlan>();
```

4. **Transaction Optimization**:

```typescript
// Use transactions only when necessary
// Avoid long-running transactions
```

### Performance Metrics

- Tenant creation (shared): < 2 seconds
- Tenant creation (isolated): < 30 seconds (includes provisioning)
- Config seeding: < 500ms
- Query operations: < 200ms

## Migration Strategy

### Phase 1: Create New Services (Week 1)

**Goal**: Create all new services without breaking existing code

**Tasks**:

1. Create `tenant-types.ts`
2. Create `tenant-utils.ts`
3. Create `tenant-logger.ts`
4. Create `TenantConfigService`
5. Create `TenantCreationService`
6. Create `TenantProvisioningService`
7. Create `TenantSubscriptionService`
8. Write unit tests for each service

**Validation**: All tests pass, existing code unaffected

### Phase 2: Create Query & Modification Services (Week 1)

**Goal**: Extract read and update operations

**Tasks**:

1. Create `TenantQueryService`
2. Create `TenantModificationService`
3. Write unit tests

**Validation**: All tests pass, existing code unaffected

### Phase 3: Create Orchestrator (Week 2)

**Goal**: Create facade service

**Tasks**:

1. Create `TenantOrchestratorService`
2. Implement `createTenant` using specialized services
3. Implement delegation methods
4. Write integration tests

**Validation**: Integration tests pass, orchestrator works correctly

### Phase 4: Migration & Cleanup (Week 2)

**Goal**: Switch to new services and deprecate old

**Tasks**:

1. Update imports in API routes to use `TenantOrchestratorService`
2. Update imports in other services
3. Mark old `TenantService` as deprecated
4. Run full test suite
5. Performance testing
6. Remove old service after migration complete

**Validation**: All tests pass, no performance regression

## Rollback Plan

If issues arise during migration:

1. **Immediate**: Revert imports to use old `TenantService`
2. **Investigate**: Identify issue in new services
3. **Fix**: Correct issue in new services
4. **Test**: Verify fix with comprehensive tests
5. **Re-deploy**: Switch back to new services

## Documentation Updates

### Code Documentation

- JSDoc comments for all public methods
- Inline comments for complex logic
- README.md in tenant/ directory

### Architecture Documentation

- Update ADR-001 with tenant service pattern
- Update service layer documentation
- Update onboarding guide

## Success Metrics

1. **Code Quality**
   - Lines of code: 1490 → ~1200 (with better organization)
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

This refactoring transforms the monolithic `TenantService` into a set of focused, single-responsibility services that follow established patterns in the codebase. The design prioritizes:

- **Maintainability**: Clear, focused services
- **Testability**: Small, isolated units
- **Type Safety**: 100% TypeScript coverage
- **Performance**: No regression
- **Backward Compatibility**: Existing code continues to work

The phased migration approach minimizes risk while delivering immediate benefits in code quality and maintainability.
