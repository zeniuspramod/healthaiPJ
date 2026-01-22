# Implementation Plan: Isolated Tenant Creation Fix

## Overview

This implementation plan breaks down the isolated tenant creation fix into discrete coding tasks. Each task builds on previous steps and includes references to specific requirements. The plan follows the design document and ensures backward compatibility while fixing the critical bug.

## Tasks

- [x] 1. Extract configuration seeding logic into helper method
  - Create private static method `seedTenantConfiguration(tenant: Tenant): Promise<void>`
  - Move existing configuration seeding logic from `createTenant()` into the helper
  - Add JSDoc comments explaining the method's purpose and conditional usage
  - Implement idempotent behavior (check if config exists before creating)
  - Handle both diagnostic centers and hospitals/clinics
  - Add comprehensive error logging with tenant context
  - _Requirements: 3.1, 3.2, 3.3, 3.5, 6.2, 6.7_

- [ ]\* 1.1 Write property test for configuration seeding helper
  - **Property 3: Configuration Creation Success**
  - **Validates: Requirements 3.3**
  - Test that configuration is created successfully for tenants with existing databases
  - Generate random tenants (both diagnostic and hospital/clinic types)
  - Verify TenantConfig record is created with all required fields

- [ ]\* 1.2 Write property test for idempotent configuration seeding
  - **Property 4: Idempotent Configuration Seeding**
  - **Validates: Requirements 3.5**
  - Test that configuration creation is skipped when config already exists
  - Generate random tenants with existing configurations
  - Verify creation is skipped and appropriate log message is generated

- [ ] 2. Implement conditional flow in createTenant() method
  - [x] 2.1 Add deployment model check after tenant record creation
    - Check `tenant.deploymentModel === 'isolated'`
    - Add logging to indicate which flow is being executed
    - _Requirements: 1.1, 1.2, 9.2, 9.3_
  - [x] 2.2 Implement isolated tenant flow
    - Move database provisioning before configuration seeding
    - Call `DatabaseConfigurationService.provisionNewDatabase(tenant.id)`
    - Handle provisioning errors gracefully (log but don't fail)
    - Run migrations with correct schema based on tenant type
    - Call `seedTenantConfiguration(tenant)` after successful provisioning
    - Add detailed logging for each step with timestamps
    - _Requirements: 1.1, 1.3, 5.1, 5.2, 5.3, 9.1_
  - [x] 2.3 Implement shared tenant flow
    - Keep original execution order (config seeding first)
    - Call `seedTenantConfiguration(tenant)` before subscription creation
    - Ensure no database provisioning occurs
    - Add logging to confirm shared flow execution
    - _Requirements: 1.2, 2.1, 5.5_
  - [x] 2.4 Add audit logging for provisioning failures
    - Log provisioning failures with severity "critical"
    - Include full error context (tenant ID, error message, stack trace)
    - Use `AuditService.logAction()` for critical failures
    - _Requirements: 4.1, 4.2, 4.3_

- [ ]\* 2.5 Write property test for execution order correctness
  - **Property 1: Execution Order Correctness**
  - **Validates: Requirements 1.1, 1.2, 2.1**
  - Test that isolated tenants provision database before seeding config
  - Test that shared tenants seed config without provisioning
  - Generate random tenants with different deployment models
  - Mock services to track execution order
  - Verify correct order for each deployment model

- [ ]\* 2.6 Write property test for database routing correctness
  - **Property 2: Database Routing Correctness**
  - **Validates: Requirements 2.2, 2.3, 3.1, 3.2**
  - Test that diagnostic centers use getDiagnosticTenantContext
  - Test that hospitals/clinics use getTenantContext
  - Generate random tenants with different types
  - Mock context functions to verify correct routing
  - Verify routing works for both shared and isolated deployments

- [ ] 3. Enhance error handling and logging
  - [x] 3.1 Add comprehensive error logging
    - Log all errors with tenant ID, type, and step name
    - Include error stack traces for debugging
    - Add severity levels (critical, error, warning, info)
    - _Requirements: 4.2, 4.3, 4.4, 9.4_
  - [x] 3.2 Add success logging for all major steps
    - Log start and end of each step with timestamps
    - Log deployment model and execution path
    - Log total duration and success status
    - _Requirements: 4.5, 9.1, 9.2, 9.3, 9.5_
  - [x] 3.3 Improve error messages for clarity
    - Include step name in all error messages
    - Provide actionable information for debugging
    - Avoid exposing sensitive information (passwords, connection strings)
    - _Requirements: 8.4_

- [ ]\* 3.4 Write property test for error handling and logging
  - **Property 5: Error Handling and Logging**
  - **Validates: Requirements 1.4, 4.1, 4.2, 4.3, 4.4, 5.4, 9.4**
  - Test that errors are logged with full context
  - Test that execution continues after non-critical failures
  - Generate random failure scenarios (provisioning, migration, config seeding)
  - Verify error logs include tenant ID, type, step name, and error details
  - Verify appropriate severity levels are used

- [ ]\* 3.5 Write property test for success logging completeness
  - **Property 6: Success Logging Completeness**
  - **Validates: Requirements 4.5, 9.1, 9.2, 9.3, 9.5**
  - Test that all required information is logged for successful creations
  - Generate random successful tenant creations
  - Verify logs include deployment model, execution path, timestamps, and duration
  - Verify success status is logged

- [x] 4. Add migration schema selection logic
  - Ensure migrations use diagnostic schema for diagnostic centers
  - Ensure migrations use application schema for hospitals/clinics
  - Pass `tenant.type` to `runMigrationsOnDatabase()` method
  - Add logging to indicate which schema is being used
  - _Requirements: 5.2_

- [ ]\* 4.1 Write property test for migration schema selection
  - **Property 7: Migration Schema Selection**
  - **Validates: Requirements 5.2**
  - Test that diagnostic centers use diagnostic schema
  - Test that hospitals/clinics use application schema
  - Generate random isolated tenants of different types
  - Mock runMigrationsOnDatabase to verify correct schema parameter
  - Verify schema selection for all tenant types

- [x] 5. Checkpoint - Ensure all tests pass
  - Run all existing tests to verify backward compatibility
  - Run new property tests to verify correctness properties
  - Fix any failing tests
  - Ensure no TypeScript errors or ESLint warnings
  - Ask the user if questions arise

- [ ] 6. Write integration tests for all tenant creation scenarios
  - [ ]\* 6.1 Write integration test for isolated diagnostic center creation
    - Create test tenant with deploymentModel: 'isolated', type: 'diagnostic_center'
    - Verify database is provisioned
    - Verify migrations run with diagnostic schema
    - Verify configuration is seeded to isolated database
    - Verify subscription and admin are created
    - _Requirements: 7.1_
  - [ ]\* 6.2 Write integration test for isolated hospital/clinic creation
    - Create test tenant with deploymentModel: 'isolated', type: 'hospital'
    - Verify database is provisioned
    - Verify migrations run with application schema
    - Verify configuration is seeded to isolated database
    - Verify subscription and admin are created
    - _Requirements: 7.2_
  - [ ]\* 6.3 Write integration test for shared diagnostic center creation (regression)
    - Create test tenant with deploymentModel: 'shared', type: 'diagnostic_center'
    - Verify configuration is seeded to shared diagnostic database
    - Verify no database provisioning occurs
    - Verify subscription and admin are created
    - _Requirements: 7.3_
  - [ ]\* 6.4 Write integration test for shared hospital/clinic creation (regression)
    - Create test tenant with deploymentModel: 'shared', type: 'hospital'
    - Verify configuration is seeded to shared application database
    - Verify no database provisioning occurs
    - Verify subscription and admin are created
    - _Requirements: 7.4_

- [ ] 7. Write error scenario tests
  - [ ]\* 7.1 Write test for database provisioning failure
    - Mock DatabaseConfigurationService.provisionNewDatabase to return failure
    - Verify error is logged with severity "critical"
    - Verify tenant creation continues (non-critical failure)
    - Verify tenant record is returned
    - _Requirements: 7.6_
  - [ ]\* 7.2 Write test for migration failure
    - Mock DatabaseIsolationService.runMigrationsOnDatabase to throw error
    - Verify error is logged with full context
    - Verify tenant creation continues
    - _Requirements: 7.6_
  - [ ]\* 7.3 Write test for configuration seeding failure (isolated tenant)
    - Mock getTenantContext/getDiagnosticTenantContext to throw error
    - Verify error is logged with tenant context
    - Verify tenant creation continues
    - _Requirements: 7.6_
  - [ ]\* 7.4 Write test for configuration seeding failure (shared tenant)
    - Mock getTenantContext/getDiagnosticTenantContext to throw error
    - Verify error is logged with tenant context
    - Verify tenant creation continues
    - _Requirements: 7.6_
  - [ ]\* 7.5 Write test for subscription creation failure
    - Mock createSubscriptionForTenant to throw error
    - Verify error is logged
    - Verify tenant creation continues
    - _Requirements: 7.6_
  - [ ]\* 7.6 Write test for admin user creation failure
    - Mock AdministratorProvisioningService.createAdministrator to throw error
    - Verify error is logged
    - Verify tenant creation continues
    - _Requirements: 7.6_

- [x] 8. Verify backward compatibility
  - [ ]\* 8.1 Write property test for function signature compatibility
    - **Property 9: Function Signature Compatibility**
    - **Validates: Requirements 6.5**
    - Verify createTenant() accepts same parameters as before
    - Verify return type is Promise<Tenant>
    - Test with various parameter combinations
    - Ensure no breaking changes to API
  - [ ]\* 8.2 Write property test for tenant record return
    - **Property 8: Tenant Record Return**
    - **Validates: Requirements 1.5**
    - Test that tenant record is always returned
    - Generate random tenant creation requests
    - Simulate various failure scenarios
    - Verify valid tenant record is returned in all cases
  - [ ]\* 8.3 Write property test for error message clarity
    - **Property 10: Error Message Clarity**
    - **Validates: Requirements 8.4**
    - Test that error messages indicate which step failed
    - Generate random failure scenarios
    - Verify error messages include step names
    - Verify messages are actionable for debugging

- [ ] 9. Final checkpoint - Comprehensive testing
  - Run full test suite (unit + property + integration)
  - Verify all correctness properties pass
  - Verify all existing tests still pass (regression check)
  - Check code coverage (target: 90% line coverage, 85% branch coverage)
  - Run TypeScript compiler to verify no type errors
  - Run ESLint to verify no warnings
  - Ask the user if questions arise

- [ ] 10. Code review and documentation
  - Review code for adherence to platform standards
  - Verify no code duplication
  - Verify proper TypeScript types (no `any`)
  - Verify comprehensive error handling
  - Verify JSDoc comments are complete
  - Verify logging follows platform standards
  - Update any relevant documentation
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7_

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Property tests validate universal correctness properties
- Integration tests validate end-to-end flows
- Error scenario tests validate error handling behavior
- The fix maintains 100% backward compatibility
- No database schema changes are required
- The function signature of `createTenant()` remains unchanged
