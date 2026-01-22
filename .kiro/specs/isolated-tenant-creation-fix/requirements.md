# Requirements Document

## Introduction

This specification addresses a critical bug in the tenant creation flow where creating a tenant with an isolated database deployment model fails. The issue occurs because the system attempts to seed tenant configuration before the isolated database has been provisioned, causing the configuration seeding step to fail when it tries to connect to a non-existent database.

## Glossary

- **Tenant**: An organization (diagnostic center, hospital, or clinic) using the platform
- **Deployment_Model**: The database architecture for a tenant (either "shared" or "isolated")
- **Isolated_Database**: A dedicated database instance provisioned exclusively for a single tenant
- **Shared_Database**: A multi-tenant database instance shared across multiple tenants
- **Tenant_Configuration**: Initial settings and metadata stored in the tenant's database
- **Database_Provisioning**: The process of creating and initializing a new database instance
- **Configuration_Seeding**: The process of creating initial TenantConfig records in a database
- **Diagnostic_Center**: A tenant type that uses the diagnostic schema
- **Hospital_Clinic**: A tenant type that uses the application schema
- **TenantService**: The service responsible for orchestrating tenant creation
- **DatabaseConfigurationService**: The service responsible for database provisioning and configuration management

## Requirements

### Requirement 1: Reorder Tenant Creation Steps for Isolated Tenants

**User Story:** As a super admin, I want to create isolated database tenants successfully, so that diagnostic centers and hospitals can have dedicated database instances.

#### Acceptance Criteria

1. WHEN creating a tenant with deploymentModel "isolated", THE TenantService SHALL provision the database BEFORE seeding tenant configuration
2. WHEN creating a tenant with deploymentModel "shared", THE TenantService SHALL seed tenant configuration BEFORE database provisioning (maintaining current behavior)
3. WHEN database provisioning completes successfully, THE TenantService SHALL proceed to seed tenant configuration
4. WHEN database provisioning fails for an isolated tenant, THE TenantService SHALL log the error and continue with remaining steps
5. WHEN all tenant creation steps complete, THE TenantService SHALL return the created tenant record

### Requirement 2: Maintain Backward Compatibility for Shared Tenants

**User Story:** As a super admin, I want shared tenant creation to continue working as before, so that existing functionality is not disrupted.

#### Acceptance Criteria

1. WHEN creating a tenant with deploymentModel "shared", THE TenantService SHALL execute steps in the original order
2. WHEN creating a shared diagnostic center, THE TenantService SHALL seed configuration to the shared diagnostic database
3. WHEN creating a shared hospital/clinic, THE TenantService SHALL seed configuration to the shared application database
4. WHEN shared tenant creation completes, THE TenantService SHALL create subscription and admin user as before

### Requirement 3: Handle Configuration Seeding for Both Tenant Types

**User Story:** As a system, I want to seed tenant configuration correctly for both diagnostic centers and hospitals/clinics, so that each tenant type gets the appropriate schema.

#### Acceptance Criteria

1. WHEN seeding configuration for a diagnostic center, THE TenantService SHALL use getDiagnosticTenantContext to connect to the correct database
2. WHEN seeding configuration for a hospital/clinic, THE TenantService SHALL use getTenantContext to connect to the correct database
3. WHEN the database exists (isolated or shared), THE TenantService SHALL successfully create the TenantConfig record
4. WHEN configuration seeding fails, THE TenantService SHALL log the error with detailed context
5. WHEN configuration already exists, THE TenantService SHALL skip creation and log a message

### Requirement 4: Provide Clear Error Messages and Audit Logging

**User Story:** As a system administrator, I want clear error messages and audit logs, so that I can diagnose and resolve tenant creation failures.

#### Acceptance Criteria

1. WHEN database provisioning fails, THE TenantService SHALL log the error with severity "critical" to the audit system
2. WHEN configuration seeding fails, THE TenantService SHALL log the error with detailed context including tenant ID and type
3. WHEN a tenant creation step fails, THE TenantService SHALL include the step name in the error message
4. WHEN tenant creation completes with warnings, THE TenantService SHALL log all warnings for review
5. WHEN tenant creation succeeds, THE TenantService SHALL log success messages for each major step

### Requirement 5: Ensure Database Migrations Run After Provisioning

**User Story:** As a system, I want database migrations to run immediately after provisioning, so that the isolated database has the correct schema before configuration seeding.

#### Acceptance Criteria

1. WHEN an isolated database is provisioned successfully, THE TenantService SHALL run migrations on the new database
2. WHEN running migrations, THE TenantService SHALL use the correct schema based on tenant type (diagnostic vs application)
3. WHEN migrations complete successfully, THE TenantService SHALL proceed to configuration seeding
4. WHEN migrations fail, THE TenantService SHALL log the error and mark the database provisioning as failed
5. WHEN migrations are skipped (shared tenant), THE TenantService SHALL proceed directly to configuration seeding

### Requirement 6: Prevent Technical Debt and Ensure Code Quality

**User Story:** As a developer, I want the fix to follow platform standards and not introduce technical debt, so that the codebase remains maintainable.

#### Acceptance Criteria

1. WHEN implementing the fix, THE code SHALL follow the existing patterns in TenantService
2. WHEN implementing the fix, THE code SHALL NOT duplicate logic - it SHALL extract common configuration seeding logic into a helper method
3. WHEN implementing the fix, THE code SHALL use proper TypeScript types with no `any` types
4. WHEN implementing the fix, THE code SHALL include comprehensive error handling with typed errors
5. WHEN implementing the fix, THE code SHALL maintain the existing function signature of `createTenant()` for backward compatibility
6. WHEN implementing the fix, THE code SHALL NOT bypass the service layer or use direct database access
7. WHEN implementing the fix, THE code SHALL include JSDoc comments explaining the conditional flow

### Requirement 7: Comprehensive Testing and Validation

**User Story:** As a QA engineer, I want comprehensive tests to verify the fix works correctly, so that we can prevent regressions.

#### Acceptance Criteria

1. WHEN testing the fix, THERE SHALL be integration tests for isolated diagnostic center creation
2. WHEN testing the fix, THERE SHALL be integration tests for isolated hospital/clinic creation
3. WHEN testing the fix, THERE SHALL be integration tests for shared diagnostic center creation (regression test)
4. WHEN testing the fix, THERE SHALL be integration tests for shared hospital/clinic creation (regression test)
5. WHEN testing the fix, THERE SHALL be unit tests for the configuration seeding helper method
6. WHEN testing the fix, THERE SHALL be tests for error scenarios (provisioning failure, config seeding failure)
7. WHEN testing the fix, ALL existing tests SHALL continue to pass without modification

### Requirement 8: Safe Deployment and Rollback Strategy

**User Story:** As a DevOps engineer, I want a safe deployment strategy with rollback capability, so that we can deploy confidently.

#### Acceptance Criteria

1. WHEN deploying the fix, THE deployment SHALL be done during low-traffic hours
2. WHEN deploying the fix, THERE SHALL be a documented rollback procedure
3. WHEN deploying the fix, THE system SHALL log all tenant creation attempts with deployment version
4. WHEN a tenant creation fails after deployment, THE system SHALL provide clear error messages indicating which step failed
5. WHEN rolling back, THE previous version SHALL be able to handle tenants created by the new version

### Requirement 9: Monitoring and Observability

**User Story:** As a system administrator, I want detailed monitoring of tenant creation, so that I can quickly identify and resolve issues.

#### Acceptance Criteria

1. WHEN creating a tenant, THE system SHALL log the start and end of each major step with timestamps
2. WHEN creating a tenant, THE system SHALL log the deployment model being used
3. WHEN creating a tenant, THE system SHALL log the execution path taken (isolated vs shared flow)
4. WHEN a step fails, THE system SHALL log the error with full context (tenant ID, step name, error details)
5. WHEN tenant creation completes, THE system SHALL log the total duration and success/failure status

## Validation and Safety Checks

### Pre-Implementation Checklist

Before implementing the fix, verify:

- [ ] All existing tenant creation tests are documented and passing
- [ ] The current shared tenant creation flow is fully understood
- [ ] The error scenarios are documented (what happens when each step fails)
- [ ] The rollback strategy is defined

### Implementation Safety Rules

1. **No Breaking Changes**: The `createTenant()` function signature MUST NOT change
2. **No Code Duplication**: Extract common logic into helper methods
3. **No Direct DB Access**: Continue using service layer and factory functions
4. **No `any` Types**: Use proper TypeScript types throughout
5. **No Silent Failures**: All errors must be logged and handled appropriately
6. **No Hardcoded Values**: Use environment variables and configuration

### Testing Requirements

#### Unit Tests Required

1. Test configuration seeding helper method with both tenant types
2. Test configuration seeding helper method with existing config (skip scenario)
3. Test configuration seeding helper method with database connection failure
4. Test deployment model detection logic

#### Integration Tests Required

1. **Isolated Diagnostic Center Creation** (NEW)
   - Verify database is provisioned first
   - Verify migrations run successfully
   - Verify configuration is seeded
   - Verify subscription is created
   - Verify admin user is created

2. **Isolated Hospital/Clinic Creation** (NEW)
   - Verify database is provisioned first
   - Verify migrations run successfully
   - Verify configuration is seeded
   - Verify subscription is created
   - Verify admin user is created

3. **Shared Diagnostic Center Creation** (REGRESSION)
   - Verify configuration is seeded to shared DB
   - Verify subscription is created
   - Verify admin user is created
   - Verify no database provisioning occurs

4. **Shared Hospital/Clinic Creation** (REGRESSION)
   - Verify configuration is seeded to shared DB
   - Verify subscription is created
   - Verify admin user is created
   - Verify no database provisioning occurs

#### Error Scenario Tests Required

1. Test isolated tenant creation when database provisioning fails
2. Test isolated tenant creation when migrations fail
3. Test isolated tenant creation when configuration seeding fails
4. Test shared tenant creation when configuration seeding fails
5. Test tenant creation when subscription creation fails
6. Test tenant creation when admin user creation fails

### Code Review Checklist

Before merging, verify:

- [ ] Code follows existing TenantService patterns
- [ ] No code duplication - common logic extracted
- [ ] Proper error handling with typed errors
- [ ] Comprehensive logging at each step
- [ ] JSDoc comments explain the conditional flow
- [ ] No `any` types used
- [ ] No direct database access
- [ ] Function signature unchanged
- [ ] All tests passing (existing + new)
- [ ] No ESLint warnings
- [ ] No TypeScript errors

### Deployment Checklist

Before deploying to production:

- [ ] All tests passing in staging environment
- [ ] Manual testing completed for all scenarios
- [ ] Rollback procedure documented and tested
- [ ] Monitoring dashboards configured
- [ ] Error alerting configured
- [ ] Deployment scheduled during low-traffic window
- [ ] Team notified of deployment
- [ ] Rollback plan communicated

### Post-Deployment Validation

After deploying, verify:

- [ ] Create a test isolated diagnostic center - SUCCESS
- [ ] Create a test isolated hospital - SUCCESS
- [ ] Create a test shared diagnostic center - SUCCESS (regression check)
- [ ] Create a test shared hospital - SUCCESS (regression check)
- [ ] Check error logs for any unexpected errors
- [ ] Verify monitoring dashboards show successful creations
- [ ] Verify audit logs are being created correctly

## Success Metrics

The fix is considered successful when:

1. **Functionality**: All 4 tenant creation scenarios work correctly (isolated diagnostic, isolated hospital, shared diagnostic, shared hospital)
2. **Reliability**: Tenant creation success rate is 100% for valid inputs
3. **Performance**: Tenant creation time does not increase by more than 10%
4. **Quality**: No new ESLint warnings or TypeScript errors introduced
5. **Maintainability**: Code complexity does not increase (measured by cyclomatic complexity)
6. **Observability**: All tenant creation attempts are logged with full context

## Risk Assessment

### High Risk Areas

1. **Shared Tenant Creation**: Any changes to the shared tenant flow could break existing functionality
   - **Mitigation**: Comprehensive regression tests, feature flag for gradual rollout

2. **Database Provisioning**: Failures in provisioning could leave tenants in inconsistent state
   - **Mitigation**: Proper error handling, audit logging, ability to retry provisioning

3. **Configuration Seeding**: Failures could prevent tenant from functioning
   - **Mitigation**: Idempotent configuration seeding (check if exists before creating)

### Medium Risk Areas

1. **Subscription Creation**: Failures could leave tenant without licenses
   - **Mitigation**: Already handled gracefully (logged but doesn't fail creation)

2. **Admin User Creation**: Failures could leave tenant without admin access
   - **Mitigation**: Already handled gracefully (logged but doesn't fail creation)

### Low Risk Areas

1. **Audit Logging**: Failures in audit logging should not affect tenant creation
   - **Mitigation**: Already handled with try-catch blocks

## Rollback Plan

If issues are discovered after deployment:

1. **Immediate Rollback** (if critical issues):

   ```bash
   # Revert to previous version
   git revert <commit-hash>
   git push
   # Deploy previous version
   ```

2. **Gradual Rollback** (if minor issues):
   - Disable isolated tenant creation in UI
   - Fix issues in new version
   - Re-deploy fixed version

3. **Data Cleanup** (if needed):
   - Identify tenants created with new version
   - Verify their state
   - Manually fix any inconsistencies

## Appendix: Current vs Proposed Flow

### Current Flow (Broken for Isolated)

```
1. Create Tenant Record (deploymentModel: 'isolated')
2. Seed Tenant Configuration → FAILS (DB doesn't exist)
3. Create Subscription (never reached)
4. Provision Database (never reached)
5. Create Admin User (never reached)
```

### Proposed Flow (Fixed)

#### For Isolated Tenants:

```
1. Create Tenant Record (deploymentModel: 'isolated')
2. Provision Database → Creates DB, runs migrations
3. Seed Tenant Configuration → Now DB exists, succeeds
4. Create Subscription
5. Create Admin User
```

#### For Shared Tenants (Unchanged):

```
1. Create Tenant Record (deploymentModel: 'shared')
2. Seed Tenant Configuration → Shared DB already exists, succeeds
3. Create Subscription
4. Create Admin User
```
