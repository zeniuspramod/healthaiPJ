# Administrator Provisioning Service Refactoring - Requirements

## Overview

Refactor the monolithic `AdministratorProvisioningService` (1,679 lines) into a set of focused, single-responsibility services following the established service layer pattern used in the tenant service refactoring.

## Problem Statement

The current `AdministratorProvisioningService` suffers from:

1. **Multiple Responsibilities** - Handles 10+ different concerns in a single service
2. **Code Duplication** - ~400 lines of repeated database routing logic across 10+ methods
3. **Wrong Responsibilities** - Contains `ensureTenantConfiguration()` method (178 lines) that belongs in `TenantConfigService`
4. **Inconsistent Database Access** - Three different patterns (Prisma context, raw SQL, direct client)
5. **Poor Maintainability** - 1,679 lines make it difficult to understand, test, and modify

## Goals

1. **Reduce Code Size** - From 1,679 lines to ~1,200 lines through elimination of duplication
2. **Improve Maintainability** - Split into focused services with single responsibilities
3. **Eliminate Duplication** - Extract database routing logic to shared adapter (eliminate 400 lines)
4. **Correct Responsibilities** - Move tenant configuration logic to `TenantConfigService`
5. **Consistent Patterns** - Follow `service-template.ts` and tenant service refactoring pattern
6. **Zero Breaking Changes** - Maintain backward compatibility throughout migration

## User Stories

### US-1: As a developer, I want focused services so I can understand and modify code easily

**Acceptance Criteria:**

- 1.1 Each service has ONE clear responsibility
- 1.2 Service files are < 200 lines each
- 1.3 Method complexity is low (< 10 cyclomatic complexity)
- 1.4 All services follow `service-template.ts` structure

### US-2: As a developer, I want zero code duplication so maintenance is easier

**Acceptance Criteria:**

- 2.1 Database routing logic exists in ONE place only
- 2.2 No repeated code patterns across services
- 2.3 Shared utilities are extracted to common modules
- 2.4 Total duplication is 0% (measured by code analysis tools)

### US-3: As a developer, I want correct separation of concerns so code is in the right place

**Acceptance Criteria:**

- 3.1 Tenant configuration logic is in `TenantConfigService`, not administrator service
- 3.2 Administrator services only handle administrator operations
- 3.3 Database routing is abstracted in adapter layer
- 3.4 No circular dependencies between services

### US-4: As a developer, I want consistent database access patterns so code is predictable

**Acceptance Criteria:**

- 4.1 All database operations go through `AdministratorDatabaseAdapter`
- 4.2 Adapter handles routing to correct database (diagnostic/dental/application)
- 4.3 No direct database client usage in service methods
- 4.4 Consistent error handling across all database operations

### US-5: As a developer, I want backward compatibility so existing code continues to work

**Acceptance Criteria:**

- 5.1 `AdministratorOrchestratorService` maintains original API
- 5.2 All existing method signatures are preserved
- 5.3 All existing tests pass without modification
- 5.4 No breaking changes to API routes or consumers

### US-6: As a developer, I want comprehensive tests so I can refactor safely

**Acceptance Criteria:**

- 6.1 Unit test coverage > 90% for all new services
- 6.2 Integration tests verify complete workflows
- 6.3 Tests verify tenant isolation is maintained
- 6.4 Tests verify database routing works correctly

### US-7: As a developer, I want clear migration path so refactoring is low-risk

**Acceptance Criteria:**

- 7.1 Migration can be done incrementally (phase by phase)
- 7.2 Old service can coexist with new services during migration
- 7.3 Rollback plan is documented and tested
- 7.4 Each phase has clear validation criteria

## Functional Requirements

### FR-1: Service Structure

**FR-1.1** Create `AdministratorOrchestratorService` as facade maintaining original API

**FR-1.2** Create `AdministratorCreationService` for creating administrator accounts

**FR-1.3** Create `AdministratorLifecycleService` for activate/deactivate/delete operations

**FR-1.4** Create `AdministratorQueryService` for retrieving administrators (list, get details)

**FR-1.5** Create `AdministratorNotificationService` for email notifications

**FR-1.6** Create `administrator-utils.ts` for shared utility functions (including database routing)

**FR-1.7** Create `administrator-logger.ts` for structured logging

**FR-1.8** Create `administrator-types.ts` for type definitions

**Note:** Password operations are handled by `AuthIdentityService` in management DB, not in tenant databases. Database routing logic will be in utility functions, leveraging existing infrastructure services (`shared-database-client.ts` for shared database access, `database-configuration-service.ts` for isolated database configuration).

### FR-2: Database Routing Utilities

**FR-2.1** Utility functions determine target database based on tenant type and deployment model

**FR-2.2** Route diagnostic centers to diagnostic database using `getDiagnosticTenantContext()`

**FR-2.3** Route dental clinics to dental database using `getDentalTenantContext()`

**FR-2.4** Route hospitals/clinics/practices to application database using `getTenantContext()` or `querySharedDb()`

**FR-2.5** Isolated databases are handled automatically by context functions (`getTenantContext`, `getDiagnosticTenantContext`, `getDentalTenantContext`)

**FR-2.6** Context functions internally use `DatabaseConfigurationService` for isolated database credentials and create cached Prisma clients

**FR-2.7** Handle error cases gracefully with consistent error messages

**Note:** Database routing utilities will use existing database context functions (`getTenantContext`, `getDiagnosticTenantContext`, `getDentalTenantContext`) which already handle both shared and isolated deployments internally. The context functions check the deployment model and create the appropriate Prisma client with proper connection pooling and credential management.

### FR-3: Tenant Configuration

**FR-3.1** Move `ensureTenantConfiguration()` method to `TenantConfigService`

**FR-3.2** Rename to `ensureConfigExists()` for clarity

**FR-3.3** Update all callers to use `TenantConfigService.ensureConfigExists()`

**FR-3.4** Maintain self-healing behavior (create config if missing)

**FR-3.5** Support all tenant types (diagnostic/dental/application)

### FR-4: Administrator Creation

**FR-4.1** Support manual password creation

**FR-4.2** Support activation token generation

**FR-4.3** Validate password strength (utility function)

**FR-4.4** Send welcome email with activation link

**FR-4.5** Store verification token via `AuthIdentityService`

**FR-4.6** Delegate to `UserCreationService` for identity + profile creation

**FR-4.7** Ensure tenant configuration exists before creation (via `TenantConfigService`)

**FR-4.8** Password is set in `AuthIdentity` (management DB), not in tenant database

### FR-5: Administrator Lifecycle

**FR-5.1** Deactivate administrator (set isActive = false in tenant database)

**FR-5.2** Reactivate administrator (set isActive = true in tenant database)

**FR-5.3** Delete administrator (hard delete from tenant database)

**FR-5.4** Sync status changes with `AuthIdentity` in management database

**FR-5.5** Handle errors gracefully

**Note:** Lifecycle operations update the user profile in the tenant database (diagnostic/dental/application) and sync the status with `AuthIdentity` in the management database. Password operations are separate and handled by `AuthIdentityService`.

### FR-6: Password Operations (via AuthIdentityService)

**FR-6.1** Password reset generates activation token (handled by `AuthIdentityService.generateActivationToken()`)

**FR-6.2** Password validation uses `AuthIdentityService.verifyPassword()`

**FR-6.3** Password strength validation remains in administrator utilities

**FR-6.4** Activation token generation uses `AuthIdentityService.generateActivationToken()`

**FR-6.5** Verification token storage uses `AuthIdentityService.storeVerificationToken()`

**FR-6.6** Password updates use `AuthIdentityService.updatePassword()`

**Note:** Passwords are ONLY stored in `authIdentities` table in management DB, never in tenant databases (diagnostic/dental/application). All password operations are delegated to `AuthIdentityService` which manages the `authIdentities` table.

### FR-7: Query Operations

**FR-6.1** List administrators for a tenant

**FR-7.1** List administrators for a tenant

**FR-7.2** Get administrator details by ID

**FR-7.3** Filter administrators by role, status

**FR-7.4** Return consistent data structure across all database types

### FR-8: Notifications

**FR-8.1** Send welcome email with activation link

**FR-8.2** Send password reset email

**FR-8.3** Include tenant name and branding

**FR-8.4** Handle email failures gracefully (don't block operations)

### FR-9: Logging

**FR-9.1** Log all administrator operations

**FR-9.2** Include tenant context in logs

**FR-9.3** Log errors with full context

**FR-9.4** Use structured logging format

**Note**: Bulk administrator creation functionality has been removed from scope as investigation revealed it is not used anywhere in the codebase (no API endpoints, no frontend components). Can be added later if needed (YAGNI principle).

## Non-Functional Requirements

### NFR-1: Performance

**NFR-1.1** No performance regression compared to current implementation

**NFR-1.2** Administrator creation completes in < 2 seconds

**NFR-1.3** List operations complete in < 500ms

### NFR-2: Reliability

**NFR-2.1** All operations are idempotent where possible

**NFR-2.2** Graceful degradation for non-critical operations (email, logging)

**NFR-2.3** Proper error handling with meaningful error messages

**NFR-2.4** Transaction support for multi-step operations

### NFR-3: Security

**NFR-3.1** Tenant isolation is enforced in all database operations

**NFR-3.2** Passwords are never logged or exposed

**NFR-3.3** Activation tokens are cryptographically secure

**NFR-3.4** Password strength validation follows security best practices

### NFR-4: Maintainability

**NFR-4.1** All services follow `service-template.ts` structure

**NFR-4.2** JSDoc comments for all public methods

**NFR-4.3** Type safety (no `any` types except where necessary)

**NFR-4.4** Clear separation of concerns

### NFR-5: Testability

**NFR-5.1** Unit test coverage > 90%

**NFR-5.2** Integration test coverage > 80%

**NFR-5.3** All critical paths have 100% coverage

**NFR-5.4** Tests are isolated and don't depend on external services

### NFR-6: Compatibility

**NFR-6.1** Backward compatible with existing API

**NFR-6.2** No breaking changes to method signatures

**NFR-6.3** Existing tests pass without modification

**NFR-6.4** Can coexist with old service during migration

## Technical Constraints

### TC-1: Technology Stack

- TypeScript 5.7.2
- Prisma ORM
- PostgreSQL databases (management, application, diagnostic, dental)
- Node.js runtime

### TC-2: Existing Dependencies

- Must use `@healthai/database` for database contexts
- Must use `UserCreationService` for user creation
- Must use `AuthIdentityService` for identity management
- Must use `TenantConfigService` for tenant configuration
- Must use `AuditService` for audit logging

### TC-3: Database Routing

- Diagnostic centers → `getDiagnosticTenantContext()`
- Dental clinics → `getDentalTenantContext()`
- Hospitals/clinics/practices → `getTenantContext()`
- Isolated tenants → Direct PostgreSQL client with encrypted connection string

### TC-4: Service Template Compliance

- All services must follow `documentation/templates/service-template.ts`
- All services must have type definitions
- All services must have JSDoc comments
- All services must enforce tenant isolation

## Success Metrics

### Code Quality Metrics

| Metric                | Current    | Target      | Improvement  |
| --------------------- | ---------- | ----------- | ------------ |
| Total Lines           | 1,679      | ~950        | -729 (-43%)  |
| Duplicated Code       | ~400 lines | 0 lines     | -400 (-100%) |
| Average Method Size   | ~50 lines  | ~20 lines   | -30 (-60%)   |
| Services              | 1          | 6 + 2 utils | +7           |
| Cyclomatic Complexity | >20        | <10         | Improved     |

### Test Coverage Metrics

| Metric                    | Target |
| ------------------------- | ------ |
| Unit Test Coverage        | >90%   |
| Integration Test Coverage | >80%   |
| Critical Path Coverage    | 100%   |

### Performance Metrics

| Operation                 | Target |
| ------------------------- | ------ |
| Administrator Creation    | <2s    |
| List Administrators       | <500ms |
| Get Administrator Details | <200ms |
| Lifecycle Operations      | <500ms |

## Out of Scope

The following are explicitly OUT OF SCOPE for this refactoring:

1. **New Features** - No new functionality beyond what exists today
2. **Schema Changes** - No database schema modifications
3. **API Changes** - No changes to API route signatures
4. **UI Changes** - No changes to frontend components
5. **Authentication Logic** - No changes to auth gateway or identity management
6. **Permission System** - No changes to RBAC or permissions
7. **Audit System** - No changes to audit logging infrastructure
8. **Email Templates** - No changes to email content or styling

## Dependencies

### Upstream Dependencies (Must exist before this work)

- `@healthai/database` package with all database contexts
- `UserCreationService` for user creation
- `AuthIdentityService` for identity management
- `TenantConfigService` for tenant configuration
- `AuditService` for audit logging
- `service-template.ts` documentation

### Downstream Dependencies (Will be affected by this work)

- API routes in `apps/super-admin/app/api/v1/tenants/[id]/administrators/`
- `TenantOrchestratorService` (calls administrator provisioning)
- Any other services that create administrators

## Risks and Mitigation

### Risk 1: Breaking Existing Functionality

**Likelihood:** Medium  
**Impact:** High  
**Mitigation:**

- Comprehensive test suite before refactoring
- Maintain backward compatibility with orchestrator
- Phased migration with validation at each step
- Rollback plan documented and tested

### Risk 2: Performance Regression

**Likelihood:** Low  
**Impact:** Medium  
**Mitigation:**

- Performance benchmarks before refactoring
- Performance tests after each phase
- Database query optimization
- Parallel operations where safe

### Risk 3: Tenant Isolation Bugs

**Likelihood:** Low  
**Impact:** Critical  
**Mitigation:**

- Comprehensive tenant isolation tests
- Database adapter enforces tenant filtering
- Code review focused on isolation
- Integration tests verify cross-tenant access is blocked

### Risk 4: Migration Complexity

**Likelihood:** Medium  
**Impact:** Medium  
**Mitigation:**

- Clear migration plan with phases
- Each phase is independently testable
- Can pause migration between phases
- Rollback plan for each phase

## Assumptions

1. **Existing Tests** - Current implementation has adequate test coverage to verify behavior
2. **Database Schemas** - Database schemas are stable and won't change during refactoring
3. **Service Template** - `service-template.ts` is the correct pattern to follow
4. **Tenant Service Pattern** - Tenant service refactoring pattern is proven and should be replicated
5. **No Concurrent Changes** - No other major changes to administrator provisioning during refactoring
6. **UserCreationService** - `UserCreationService` correctly handles all user creation scenarios
7. **TenantConfigService** - `TenantConfigService` can accept the `ensureConfigExists()` method

## Acceptance Criteria Summary

This refactoring is considered complete when:

1. ✅ All 6 new services + 2 utility modules are created and tested
2. ✅ `AdministratorOrchestratorService` maintains backward compatibility
3. ✅ `ensureTenantConfiguration()` is moved to `TenantConfigService`
4. ✅ Database adapter eliminates all code duplication
5. ✅ All existing tests pass without modification
6. ✅ New unit tests achieve >90% coverage
7. ✅ Integration tests verify complete workflows
8. ✅ Performance metrics meet or exceed targets
9. ✅ Code quality metrics meet targets
10. ✅ Documentation is updated
11. ✅ Migration is complete and old service is removed

## References

- **Analysis Document**: `.kiro/specs/administrator-provisioning-refactoring/ANALYSIS.md`
- **Tenant Service Design**: `.kiro/specs/tenant-service-refactoring/design.md`
- **Service Template**: `documentation/templates/service-template.ts`
- **Current Implementation**: `packages/services/src/platform/administrator-provisioning-service.ts`
- **Tenant Orchestrator**: `packages/services/src/platform/tenant/tenant-orchestrator.service.ts`

## Glossary

- **Orchestrator Service** - Facade service that maintains original API while delegating to specialized services
- **Database Adapter** - Abstraction layer that handles database routing and provides consistent CRUD operations
- **Tenant Isolation** - Ensuring data from one tenant cannot be accessed by another tenant
- **Self-Healing** - Automatically creating missing configuration when detected
- **Activation Token** - Cryptographically secure token used for account activation
- **Verification Token** - Token stored in database for validating activation/reset requests
- **Bulk Provisioning** - Creating multiple administrators at once from CSV data
- **Deployment Model** - Shared (multi-tenant database) or Isolated (dedicated database per tenant)

---

**Document Version:** 1.0  
**Last Updated:** 2026-02-02  
**Status:** Draft - Awaiting Review
