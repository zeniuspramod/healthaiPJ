# Tenant Service Refactoring - Tasks

## Phase 1: Foundation & Utilities (Week 1, Days 1-2)

### Task 1.1: Create Type Definitions

- [ ] Create `packages/services/src/platform/tenant/tenant-types.ts`
- [ ] Define all TypeScript interfaces and types
- [ ] Export types for use in other services
- [ ] Ensure 100% type coverage (no `any` types)

**Acceptance Criteria**:

- All types defined from design document
- No TypeScript errors
- Types exported correctly

### Task 1.2: Create Utility Functions

- [ ] Create `packages/services/src/platform/tenant/tenant-utils.ts`
- [ ] Implement timezone utilities
- [ ] Implement region mapping
- [ ] Implement validation utilities
- [ ] Write unit tests for all utilities

**Acceptance Criteria**:

- All utility functions implemented
- Unit test coverage > 90%
- All tests passing

### Task 1.3: Create Logging Helper

- [ ] Create `packages/services/src/platform/tenant/tenant-logger.ts`
- [ ] Implement `TenantOperationLogger` class
- [ ] Implement structured logging methods
- [ ] Implement timer functionality
- [ ] Write unit tests

**Acceptance Criteria**:

- Logger class implemented
- Consistent log format
- Unit test coverage > 90%
- All tests passing

## Phase 2: Core Services (Week 1, Days 3-5)

### Task 2.1: Create TenantConfigService

- [ ] Create `packages/services/src/platform/tenant/tenant-config.service.ts`
- [ ] Implement `seedConfig` method
- [ ] Implement `buildConfigData` method (single method for all types)
- [ ] Implement `getDatabaseContext` method
- [ ] Implement helper methods (timezone, region, dental detection)
- [ ] Write unit tests for all methods
- [ ] Test with diagnostic center data
- [ ] Test with hospital data
- [ ] Test with dental clinic data
- [ ] Test idempotency (existing config check)

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- Single method handles all tenant types
- No code duplication
- Unit test coverage > 90%
- All tests passing
- Idempotent behavior verified

### Task 2.2: Create TenantCreationService

- [ ] Create `packages/services/src/platform/tenant/tenant-creation.service.ts`
- [ ] Implement `create` method
- [ ] Implement `derivePropertiesFromPlan` method
- [ ] Implement helper methods (user limits, storage limits)
- [ ] Handle specialty associations
- [ ] Handle integration template assignments
- [ ] Write unit tests for all methods
- [ ] Test with subscription plan
- [ ] Test without subscription plan
- [ ] Test with specialties
- [ ] Test with integration templates

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- Tenant creation works correctly
- Relations created properly
- Unit test coverage > 90%
- All tests passing

### Task 2.3: Create TenantProvisioningService

- [ ] Create `packages/services/src/platform/tenant/tenant-provisioning.service.ts`
- [ ] Implement `provisionDatabase` method
- [ ] Implement `runMigrations` method
- [ ] Implement `determineSchema` method
- [ ] Implement specialty detection helper
- [ ] Write unit tests for all methods
- [ ] Test diagnostic center provisioning
- [ ] Test hospital provisioning
- [ ] Test dental clinic provisioning
- [ ] Test error handling

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- Database provisioning works correctly
- Correct schema selected based on tenant type
- Unit test coverage > 90%
- All tests passing
- Error handling verified

### Task 2.4: Create TenantSubscriptionService

- [ ] Create `packages/services/src/platform/tenant/tenant-subscription.service.ts`
- [ ] Implement `createSubscription` method
- [ ] Implement `createLicenseAssignments` method
- [ ] Implement `refreshLicenseCache` method
- [ ] Implement date calculation helper
- [ ] Write unit tests for all methods
- [ ] Test monthly billing cycle
- [ ] Test quarterly billing cycle
- [ ] Test annual billing cycle
- [ ] Test license assignments

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- Subscription creation works correctly
- License assignments created
- Unit test coverage > 90%
- All tests passing

## Phase 3: Query & Modification Services (Week 2, Days 1-2)

### Task 3.1: Create TenantQueryService

- [ ] Create `packages/services/src/platform/tenant/tenant-query.service.ts`
- [ ] Implement `findById` method
- [ ] Implement `findBySubdomain` method
- [ ] Implement `findMany` method with filters
- [ ] Implement `buildWhereClause` helper
- [ ] Write unit tests for all methods
- [ ] Test pagination
- [ ] Test search filter
- [ ] Test status filter
- [ ] Test type filter

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- All query methods work correctly
- Filters work as expected
- Unit test coverage > 90%
- All tests passing

### Task 3.2: Create TenantModificationService

- [ ] Create `packages/services/src/platform/tenant/tenant-modification.service.ts`
- [ ] Implement `update` method
- [ ] Implement `updateStatus` method
- [ ] Implement `delete` method (soft delete)
- [ ] Implement status transition validation
- [ ] Write unit tests for all methods
- [ ] Test valid status transitions
- [ ] Test invalid status transitions
- [ ] Test audit logging
- [ ] Test email notifications

**Acceptance Criteria**:

- Service follows `service-template.ts` structure
- Update operations work correctly
- Status transitions validated
- Unit test coverage > 90%
- All tests passing

## Phase 4: Orchestrator Service (Week 2, Days 3-4)

### Task 4.1: Create TenantOrchestratorService

- [ ] Create `packages/services/src/platform/tenant/tenant-orchestrator.service.ts`
- [ ] Implement `createTenant` method (main workflow)
- [ ] Implement isolated tenant flow
- [ ] Implement shared tenant flow
- [ ] Implement delegation methods for queries
- [ ] Implement delegation methods for modifications
- [ ] Write integration tests
- [ ] Test isolated diagnostic center creation
- [ ] Test shared hospital creation
- [ ] Test dental clinic creation
- [ ] Test with subscription plan
- [ ] Test with initial admin
- [ ] Test error handling and graceful degradation

**Acceptance Criteria**:

- Orchestrator follows facade pattern
- All workflows work correctly
- Delegation to specialized services works
- Integration test coverage > 80%
- All tests passing
- Backward compatibility maintained

## Phase 5: Migration & Testing (Week 2, Day 5)

### Task 5.1: Update API Routes

- [ ] Update `apps/super-admin/app/api/v1/tenants/route.ts`
- [ ] Replace `TenantService` imports with `TenantOrchestratorService`
- [ ] Update all method calls
- [ ] Test API endpoints
- [ ] Verify no breaking changes

**Acceptance Criteria**:

- All API routes updated
- All endpoints work correctly
- No breaking changes
- API tests passing

### Task 5.2: Update Service Dependencies

- [ ] Find all imports of `TenantService`
- [ ] Update to use `TenantOrchestratorService`
- [ ] Update method calls if needed
- [ ] Test affected services

**Acceptance Criteria**:

- All dependencies updated
- All services work correctly
- No breaking changes

### Task 5.3: Performance Testing

- [ ] Benchmark tenant creation (shared)
- [ ] Benchmark tenant creation (isolated)
- [ ] Benchmark query operations
- [ ] Compare with baseline performance
- [ ] Verify no regression (< 5% variance)

**Acceptance Criteria**:

- Performance benchmarks completed
- No performance regression
- Results documented

### Task 5.4: Deprecate Old Service

- [ ] Mark `TenantService` as deprecated
- [ ] Add deprecation comments
- [ ] Update documentation
- [ ] Create migration guide

**Acceptance Criteria**:

- Old service marked deprecated
- Documentation updated
- Migration guide created

### Task 5.5: Final Testing & Cleanup

- [ ] Run full test suite
- [ ] Fix any failing tests
- [ ] Run linter and fix issues
- [ ] Run type checker
- [ ] Code review
- [ ] Update CHANGELOG

**Acceptance Criteria**:

- All tests passing
- No linting errors
- No type errors
- Code review approved
- CHANGELOG updated

## Phase 6: Documentation & Cleanup (Week 3, Day 1)

### Task 6.1: Update Documentation

- [ ] Create README.md in `tenant/` directory
- [ ] Document service architecture
- [ ] Document usage examples
- [ ] Update ADR-001 with tenant service pattern
- [ ] Update onboarding guide

**Acceptance Criteria**:

- README created
- Architecture documented
- Examples provided
- ADR updated

### Task 6.2: Remove Old Service (After Verification)

- [ ] Verify all migrations complete
- [ ] Verify all tests passing
- [ ] Remove old `tenant-service.ts`
- [ ] Update imports if any remain
- [ ] Final test run

**Acceptance Criteria**:

- Old service removed
- No broken imports
- All tests passing

## Success Criteria

- [ ] All services follow `service-template.ts` structure
- [ ] Zero code duplication
- [ ] Unit test coverage > 90%
- [ ] Integration test coverage > 80%
- [ ] No performance regression
- [ ] 100% TypeScript type coverage
- [ ] All tests passing
- [ ] Code review approved
- [ ] Documentation complete
- [ ] Backward compatibility maintained

## Estimated Timeline

- **Week 1**: Foundation, utilities, and core services (Tasks 1.1-2.4)
- **Week 2**: Query/modification services, orchestrator, migration (Tasks 3.1-5.5)
- **Week 3**: Documentation and cleanup (Task 6.1-6.2)

**Total**: ~3 weeks

## Notes

- Each task should be completed and tested before moving to the next
- Integration tests should be run after each phase
- Performance benchmarks should be taken before and after migration
- Rollback plan should be ready at each phase
- Code reviews should be done for each service before proceeding
