# Tenant Service Refactoring

## Overview

The `TenantService` class has grown to 1490 lines with significant code duplication, poor abstraction, and inconsistent patterns. This refactoring will transform it into a well-architected, maintainable service following SOLID principles and DRY (Don't Repeat Yourself) methodology.

## Problem Statement

### Current Issues

1. **Massive Code Duplication**
   - Config building logic repeated 3 times (diagnostic, application, dental)
   - Existing config check logic duplicated across all tenant types
   - Error handling patterns copy-pasted throughout
   - Logging statements repeated with minor variations
   - Timing/duration tracking duplicated in every step

2. **Poor Abstraction**
   - No separation of concerns between orchestration and execution
   - Business logic mixed with infrastructure concerns
   - No reusable helper functions for common operations
   - Hardcoded values scattered throughout

3. **Inconsistent Validation**
   - `existingConfig` check doesn't validate all fields like creation does
   - No validation of required fields before database operations
   - Incomplete error context in some paths

4. **Excessive Nesting**
   - Deep conditional nesting (5-6 levels in places)
   - Hard to follow execution flow
   - Difficult to test individual paths

5. **Logging Bloat**
   - Verbose logging statements everywhere
   - Inconsistent log formats
   - Timing logic mixed with business logic

## User Stories

### US-1: As a developer, I want clean, maintainable code

**Acceptance Criteria:**

- Service class under 500 lines
- No code duplication
- Clear separation of concerns
- Easy to understand execution flow

### US-2: As a developer, I want consistent config handling

**Acceptance Criteria:**

- Single source of truth for config building
- Consistent validation across all tenant types
- Idempotent operations with proper checks
- Type-safe config builders

### US-3: As a developer, I want better error handling

**Acceptance Criteria:**

- Consistent error handling patterns
- Proper error context in all paths
- No silent failures
- Graceful degradation where appropriate

### US-4: As a developer, I want testable code

**Acceptance Criteria:**

- Small, focused functions
- Pure functions where possible
- Easy to mock dependencies
- Clear input/output contracts

### US-5: As a developer, I want better observability

**Acceptance Criteria:**

- Structured logging
- Consistent log levels
- Performance metrics
- Audit trail for all operations

## Functional Requirements

### FR-1: Single Config Builder (No Separate Builders per Type)

**Rationale**: Frontend sends the same set of fields for all tenant types. The service should intelligently map these fields to the appropriate database schema based on tenant type and specialty.

- Create a **single** `TenantConfigService` class following `service-template.ts`
- Methods:
  - `buildConfigData(tenant): ConfigData` - Single method that returns appropriate config based on tenant type
  - `seedConfig(tenantId, tenant): Promise<void>` - Seeds config to appropriate database
  - `getExistingConfig(tenantId, tenant): Promise<Config | null>` - Checks for existing config
  - `validateConfigData(tenant): ValidationResult` - Validates all required fields
- Internal logic routes to correct database context based on:
  - `tenant.type` (diagnostic_center, clinic, hospital, practice)
  - `tenant.specialties` (for dental detection)
- **No separate builder classes** - single service handles all types

### FR-2: Tenant Creation Service (Single Responsibility)

- Create `TenantCreationService` following `service-template.ts`
- Responsibilities:
  - Create tenant record in management DB
  - Handle specialty associations
  - Handle integration template assignments
  - Derive tenant properties from subscription plan
- Methods:
  - `create(data, performedBy): Promise<Tenant>`
  - `derivePropertiesFromPlan(plan): TenantProperties`
- **Does NOT handle**: provisioning, config seeding, admin creation

### FR-3: Tenant Provisioning Service (Single Responsibility)

- Create `TenantProvisioningService` following `service-template.ts`
- Responsibilities:
  - Database provisioning for isolated tenants
  - Running migrations with correct schema
  - Handling provisioning errors
- Methods:
  - `provisionDatabase(tenant): Promise<ProvisioningResult>`
  - `runMigrations(tenant, connectionString): Promise<void>`
  - `determineSchema(tenant): SchemaType`
- **Does NOT handle**: tenant creation, config seeding

### FR-4: Tenant Subscription Service (Single Responsibility)

- Create `TenantSubscriptionService` following `service-template.ts`
- Responsibilities:
  - Create subscriptions from plans
  - Create license assignments
  - Refresh license cache
- Methods:
  - `createSubscription(tenantId, plan): Promise<Subscription>`
  - `createLicenseAssignments(subscriptionId, licenses): Promise<void>`
  - `refreshLicenseCache(tenantId): Promise<void>`
- **Does NOT handle**: tenant creation, provisioning

### FR-5: Tenant Orchestrator Service (Facade Pattern)

- Create `TenantOrchestratorService` following orchestrator pattern (like `LabOrderOrchestratorService`)
- Responsibilities:
  - Coordinate tenant creation workflow
  - Delegate to specialized services
  - Handle execution flow (isolated vs shared)
  - Maintain backward compatibility
- Methods:
  - `createTenant(data, performedBy, initialAdmin): Promise<Tenant>` - Main entry point
  - `updateTenant(id, data, performedBy): Promise<Tenant>`
  - `deleteTenant(id, performedBy): Promise<Tenant>`
  - `getTenant(id): Promise<Tenant>`
  - `listTenants(params): Promise<{tenants, total}>`
  - `updateTenantStatus(id, status, reason, performedBy): Promise<Tenant>`
- Delegates to:
  - `TenantCreationService` for tenant creation
  - `TenantProvisioningService` for database provisioning
  - `TenantConfigService` for config seeding
  - `TenantSubscriptionService` for subscription creation
  - `AdministratorProvisioningService` for admin creation

### FR-6: Structured Logging Helper

- Create `TenantOperationLogger` utility class
- Methods:
  - `logStep(step, context): void`
  - `logError(step, error, context): void`
  - `logSuccess(operation, context, duration): void`
  - `createTimer(): Timer`
- Consistent structured logging format
- Automatic duration tracking

## Non-Functional Requirements

### NFR-1: Performance

- No performance degradation from refactoring
- Maintain current execution times
- Optimize where possible (e.g., reduce redundant queries)

### NFR-2: Backward Compatibility

- All existing functionality must work identically
- No breaking changes to public API
- Maintain current error handling behavior

### NFR-3: Code Quality

- TypeScript strict mode compliance
- 100% type coverage
- ESLint compliance
- No `any` types

### NFR-4: Testability

- Unit test coverage > 90%
- Integration tests for critical paths
- Mock-friendly architecture

### NFR-5: Maintainability

- Clear documentation
- Self-documenting code
- Consistent naming conventions
- SOLID principles

## Technical Constraints

1. **No Breaking Changes**: Public API must remain unchanged
2. **Database Compatibility**: Must work with existing database schemas
3. **Error Handling**: Must maintain current error handling behavior
4. **Logging**: Must maintain audit trail and observability
5. **Performance**: No regression in execution time

## Success Criteria

1. **Code Reduction**: Main orchestrator < 300 lines, each specialized service < 200 lines
2. **Duplication Elimination**: Zero code duplication (DRY score > 95%)
3. **Service Template Compliance**: All services follow `service-template.ts` structure
4. **Single Responsibility**: Each service has ONE clear purpose
5. **Test Coverage**: > 90% unit test coverage for each service
6. **Maintainability**: Cyclomatic complexity < 10 per function
7. **Type Safety**: 100% TypeScript type coverage, no `any` types
8. **Performance**: No regression in execution time (< 5% variance)
9. **Documentation**: All public methods documented with JSDoc
10. **Review**: Code review approval from senior engineer
11. **Backward Compatibility**: Existing code continues to work during migration

## Example: Config Service (Single Service for All Types)

```typescript
/**
 * TenantConfigService
 *
 * Purpose: Handle tenant configuration seeding across all tenant types
 *
 * Responsibilities:
 * - Build config data based on tenant type and specialty
 * - Seed config to appropriate database
 * - Check for existing config (idempotent)
 * - Validate config data
 *
 * Business Rules:
 * - Diagnostic centers: Optional address fields
 * - Application (hospital/clinic): No address fields, includes appointmentDuration
 * - Dental clinics: Required address fields + regional settings
 * - Config seeding is idempotent (checks existing before creating)
 */
export class TenantConfigService {
  /**
   * Seed tenant configuration (idempotent)
   *
   * @param tenantId - Tenant identifier
   * @param tenant - Tenant record with all fields
   * @returns Promise<void>
   *
   * Business Logic:
   * - Routes to correct database based on tenant type and specialty
   * - Checks for existing config before creating
   * - Builds config data with appropriate fields
   * - Handles timezone detection from country
   *
   * Validations:
   * - Tenant must have required fields
   * - Database context must be available
   */
  static async seedConfig(tenantId: string, tenant: Tenant): Promise<void> {
    // Determine timezone
    const timezone = this.determineTimezone(tenant);

    // Build config data
    const configData = this.buildConfigData(tenant, timezone);

    // Get database context
    const context = await this.getDatabaseContext(tenant);

    // Check existing (idempotent)
    const existing = await context.db.tenantConfig.findUnique({
      where: { tenantId },
    });

    if (existing) {
      console.log(`Config already exists for tenant: ${tenantId}`);
      return;
    }

    // Create config
    await context.db.tenantConfig.create({
      data: configData,
    });
  }

  /**
   * Build config data based on tenant type
   * Single method handles all types
   */
  private static buildConfigData(tenant: Tenant, timezone: string) {
    // Common fields for all types
    const baseConfig = {
      tenantId: tenant.id,
      tenantName: tenant.name,
      deploymentModel: tenant.deploymentModel,
      superAdminApiUrl: ServiceURLs.superAdmin.api,
      superAdminApiKey: "encrypted_placeholder",
      timezone,
      workingHoursStart: tenant.workingHoursStart || "09:00",
      workingHoursEnd: tenant.workingHoursEnd || "17:00",
      phone: tenant.phone,
      email: tenant.email,
    };

    // Type-specific fields
    if (tenant.type === "diagnostic_center") {
      return {
        ...baseConfig,
        // Optional address fields for diagnostic
        legalName: tenant.name,
        addressLine1: tenant.street,
        addressLine2: null,
        city: tenant.city,
        state: tenant.state,
        postalCode: tenant.zipCode,
      };
    }

    // Check if dental clinic
    const isDental = this.isDentalClinic(tenant);

    if (isDental) {
      return {
        ...baseConfig,
        // Required address fields for dental
        addressLine1: tenant.street || "Not provided",
        addressLine2: null,
        city: tenant.city || "Not provided",
        state: tenant.state || "Not provided",
        postalCode: tenant.zipCode || "00000",
        country: tenant.country || "USA",
        // Regional settings
        region: this.mapRegion(tenant.country),
        currency: tenant.currency || "USD",
        language: "en",
        appointmentDuration: tenant.appointmentDuration || 30,
      };
    }

    // Application (hospital/clinic)
    return {
      ...baseConfig,
      appointmentDuration: tenant.appointmentDuration || 30,
    };
  }

  /**
   * Get appropriate database context
   */
  private static async getDatabaseContext(tenant: Tenant) {
    if (tenant.type === "diagnostic_center") {
      const { getDiagnosticTenantContext } = await import("@healthai/database");
      return getDiagnosticTenantContext(tenant.id);
    }

    if (this.isDentalClinic(tenant)) {
      const { getDentalTenantContext } = await import("@healthai/database");
      return getDentalTenantContext(tenant.id);
    }

    return getTenantContext(tenant.id);
  }

  // Helper methods...
}
```

## Out of Scope

- Changing database schemas
- Modifying external service integrations
- Changing business logic or rules
- UI/UX changes
- API endpoint changes

## Dependencies

- Existing database schemas (management, application, diagnostic, dental)
- External services (DatabaseConfigurationService, AuditService, etc.)
- Current tenant creation workflow

## Risks & Mitigation

| Risk                            | Impact | Probability | Mitigation                          |
| ------------------------------- | ------ | ----------- | ----------------------------------- |
| Breaking existing functionality | High   | Medium      | Comprehensive integration tests     |
| Performance regression          | Medium | Low         | Performance benchmarks before/after |
| Incomplete refactoring          | Medium | Medium      | Phased approach with reviews        |
| Introducing new bugs            | High   | Medium      | Extensive testing, code review      |

## Service Architecture (Following service-template.ts)

### Service Structure

```
packages/services/src/platform/tenant/
├── tenant-orchestrator.service.ts      # Facade (main entry point)
├── tenant-creation.service.ts          # Tenant record creation
├── tenant-provisioning.service.ts      # Database provisioning
├── tenant-config.service.ts            # Config seeding (single service)
├── tenant-subscription.service.ts      # Subscription management
├── tenant-query.service.ts             # Tenant retrieval
├── tenant-modification.service.ts      # Tenant updates
├── tenant-utils.ts                     # Shared utilities
└── tenant-logger.ts                    # Structured logging
```

### Key Principles

1. **Single Responsibility**: Each service has ONE clear purpose
2. **No Duplication**: Shared logic in utils, not copy-pasted
3. **Orchestrator Pattern**: Main service delegates to specialized services
4. **Service Template Compliance**: All services follow `service-template.ts`
5. **Type Safety**: Use schema types, no `any` types
6. **Testability**: Small, focused methods that are easy to test

## Phased Approach

### Phase 1: Create Specialized Services (Low Risk)

- Create `TenantConfigService` (single service for all types)
- Create `TenantCreationService`
- Create `TenantProvisioningService`
- Create `TenantSubscriptionService`
- Create `TenantOperationLogger`
- Create `tenant-utils.ts`
- **No changes to existing TenantService yet**

### Phase 2: Create Query & Modification Services (Low Risk)

- Create `TenantQueryService` (extract read operations)
- Create `TenantModificationService` (extract update operations)
- **Still no changes to existing TenantService**

### Phase 3: Create Orchestrator (Medium Risk)

- Create `TenantOrchestratorService`
- Implement `createTenant` using specialized services
- Implement other methods delegating to query/modification services
- **Existing TenantService still works**

### Phase 4: Migration & Cleanup (High Risk)

- Update imports to use `TenantOrchestratorService`
- Deprecate old `TenantService`
- Remove old service after migration complete
- Final testing and documentation

## Acceptance Testing

### Test Scenarios

1. **Isolated Diagnostic Center Creation**
   - Verify database provisioning
   - Verify config seeding
   - Verify admin creation
   - Verify subscription creation

2. **Shared Hospital Creation**
   - Verify config seeding
   - Verify admin creation
   - Verify subscription creation

3. **Dental Clinic Creation (Isolated)**
   - Verify specialty detection
   - Verify dental database routing
   - Verify dental config fields

4. **Dental Clinic Creation (Shared)**
   - Verify specialty detection
   - Verify dental database routing
   - Verify dental config fields

5. **Error Handling**
   - Database provisioning failure
   - Config seeding failure
   - Admin creation failure
   - Subscription creation failure

6. **Idempotency**
   - Re-running config seeding should not fail
   - Existing config should be detected
   - No duplicate records created

## Definition of Done

- [ ] All code duplication eliminated
- [ ] Service class < 500 lines
- [ ] Helper classes created and tested
- [ ] Unit test coverage > 90%
- [ ] Integration tests passing
- [ ] Performance benchmarks passing
- [ ] Code review approved
- [ ] Documentation complete
- [ ] No breaking changes
- [ ] All acceptance tests passing

## Notes

This refactoring is critical for maintainability and future development. The current code is difficult to understand, test, and modify. A well-architected service will:

1. Reduce bugs
2. Speed up development
3. Improve code quality
4. Make testing easier
5. Enable future enhancements

The refactoring should be done incrementally with comprehensive testing at each phase to minimize risk.
