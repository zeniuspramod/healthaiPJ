# Design Document: Diagnostic Services Refactoring

## Overview

This design outlines the refactoring strategy for the diagnostic services folder to address code maintainability issues caused by large service files. The refactoring will decompose 6 critical services (>1000 lines) and review 7 medium-sized services (500-1000 lines) while maintaining complete backward compatibility.

The core design pattern is the **Facade Pattern with Specialized Services**: each large service will be split into focused, single-responsibility services, with an orchestrator service maintaining the original API contract. This approach ensures zero breaking changes while dramatically improving code organization.

### Key Design Principles

1. **Backward Compatibility First**: All existing API contracts remain unchanged
2. **Single Responsibility**: Each service handles one domain concept
3. **Incremental Migration**: New services coexist with old code during transition
4. **Testability**: Smaller services are easier to test in isolation
5. **Consistency**: All refactored services follow the same organizational pattern

## Architecture

### Current Architecture

```
packages/services/src/diagnostic/
├── home-collection-service.ts (1852 lines) ❌
├── lab-order-service.ts (1257 lines) ❌
├── imaging-order-service.ts (1118 lines) ❌
├── unified-appointment-service.ts (1085 lines) ❌
├── user-schedule-service.ts (1078 lines) ❌
├── capacity-service.ts (1012 lines) ❌
├── queue-service.ts (907 lines) ⚠️
├── result-service.ts (713 lines) ⚠️
└── ... (36 other services)
```

### Target Architecture

```
packages/services/src/diagnostic/
├── home-collection/
│   ├── home-collection-orchestrator.service.ts (facade, ~200 lines)
│   ├── home-collection-slot.service.ts (~300 lines)
│   ├── home-collection-appointment.service.ts (~250 lines)
│   ├── home-collection-route.service.ts (~200 lines)
│   ├── home-collection-sample.service.ts (~250 lines)
│   ├── home-collection-metrics.service.ts (~150 lines)
│   └── home-collection-utils.ts (shared utilities)
├── lab-order/
│   ├── lab-order-orchestrator.service.ts
│   ├── lab-order-creation.service.ts
│   ├── lab-order-status.service.ts
│   ├── lab-order-validation.service.ts
│   └── lab-order-utils.ts
├── imaging-order/
│   ├── imaging-order-orchestrator.service.ts
│   ├── imaging-order-creation.service.ts
│   ├── imaging-order-status.service.ts
│   └── imaging-order-utils.ts
└── ... (other services organized similarly)
```

### Facade Pattern Implementation

The orchestrator service acts as a facade, maintaining the original API while delegating to specialized services:

```typescript
// Original API (preserved)
export class HomeCollectionService {
  static async getAvailableSlots(params) {
    // Delegates to specialized service
    return HomeCollectionSlotService.getAvailableSlots(params);
  }

  static async bookSlot(params) {
    // Orchestrates multiple services
    const slot = await HomeCollectionSlotService.findSlotById(params.slotId);
    const appointment = await HomeCollectionAppointmentService.create(params);
    await HomeCollectionSlotService.updateSlot(slot.id, { status: "BOOKED" });
    return appointment;
  }
}
```

## Components and Interfaces

### 1. Home Collection Services Decomposition

#### HomeCollectionSlotService

**Responsibility**: Manage slot availability, creation, and booking

**Methods**:

- `getAvailableSlots(tenantContext, params)` - Query available time slots
- `checkAvailability(tenantContext, slotId)` - Verify slot availability
- `bookSlot(tenantContext, slotId, appointmentId)` - Mark slot as booked
- `releaseSlot(tenantContext, slotId)` - Free up a slot
- `createSlots(tenantContext, params)` - Create individual slots
- `bulkGenerateSlots(tenantContext, params)` - Generate multiple slots
- `findSlotById(tenantContext, slotId)` - Retrieve slot details
- `updateSlot(tenantContext, slotId, data)` - Update slot properties

**Dependencies**: Diagnostic database via tenant context

#### HomeCollectionAppointmentService

**Responsibility**: Manage home collection appointments

**Methods**:

- `getAppointments(tenantContext, filters)` - Query appointments
- `getAppointmentForNotification(tenantContext, appointmentId)` - Get appointment with notification data
- `assignPhlebotomist(tenantContext, appointmentId, phlebotomistId)` - Assign staff
- `updateCollectionStatus(tenantContext, appointmentId, status)` - Update status

**Dependencies**: Diagnostic database, HomeCollectionSlotService

#### HomeCollectionRouteService

**Responsibility**: Optimize and create collection routes

**Methods**:

- `createRoute(tenantContext, params)` - Generate optimized route
- `calculateRouteEfficiency(appointments)` - Compute route metrics

**Dependencies**: Diagnostic database, HomeCollectionAppointmentService

#### HomeCollectionSampleService

**Responsibility**: Track sample submission and receipt

**Methods**:

- `submitSamples(tenantContext, appointmentId, samples)` - Submit collected samples
- `receiveSample(tenantContext, sampleId)` - Mark sample as received at lab
- `getPendingSamples(tenantContext, filters)` - Query pending samples
- `getSubmittedSamples(tenantContext, filters)` - Query submitted samples

**Dependencies**: Diagnostic database

#### HomeCollectionMetricsService

**Responsibility**: Generate analytics and reports

**Methods**:

- `getMetrics(tenantContext, dateRange)` - Calculate performance metrics
- `getPhlebotomistPerformance(tenantContext, phlebotomistId, dateRange)` - Staff metrics
- `getCollectionEfficiency(tenantContext, dateRange)` - Efficiency reports

**Dependencies**: Diagnostic database, multiple home collection services

#### HomeCollectionOrchestratorService

**Responsibility**: Maintain original API and coordinate complex workflows

**Methods**: All original methods from HomeCollectionService, delegating to specialized services

**Dependencies**: All specialized home collection services

### 2. Lab Order Services Decomposition

#### LabOrderCreationService

**Responsibility**: Handle order creation and initialization

**Methods**:

- `createOrder(tenantContext, params)` - Create new lab order
- `validateOrderData(params)` - Validate order parameters
- `initializeOrderItems(tenantContext, orderId, items)` - Set up order items

#### LabOrderStatusService

**Responsibility**: Manage order status transitions

**Methods**:

- `updateStatus(tenantContext, orderId, status)` - Update order status
- `getOrderStatus(tenantContext, orderId)` - Query current status
- `getStatusHistory(tenantContext, orderId)` - Get status audit trail

#### LabOrderValidationService

**Responsibility**: Validate order data and business rules

**Methods**:

- `validateTestAvailability(tenantContext, testIds)` - Check test availability
- `validatePatientEligibility(tenantContext, patientId, testIds)` - Check eligibility
- `validateOrderConstraints(tenantContext, orderData)` - Validate business rules

#### LabOrderOrchestratorService

**Responsibility**: Maintain original API and coordinate workflows

**Methods**: All original methods from LabOrderService

### 3. Imaging Order Services Decomposition

Similar pattern to Lab Order services:

- ImagingOrderCreationService
- ImagingOrderStatusService
- ImagingOrderSchedulingService
- ImagingOrderOrchestratorService

### 4. Unified Appointment Services Decomposition

- UnifiedAppointmentQueryService (search and filtering)
- UnifiedAppointmentBookingService (booking logic)
- UnifiedAppointmentStatusService (status management)
- UnifiedAppointmentOrchestratorService (facade)

### 5. User Schedule Services Decomposition

- UserScheduleAvailabilityService (availability calculation)
- UserScheduleBlockService (block management)
- UserScheduleConflictService (conflict detection)
- UserScheduleOrchestratorService (facade)

### 6. Capacity Services Decomposition

- CapacityCalculationService (capacity computation)
- CapacityAllocationService (resource allocation)
- CapacityMonitoringService (utilization tracking)
- CapacityOrchestratorService (facade)

## Data Models

No changes to existing data models. All Prisma schemas remain unchanged:

- Management schema
- Application schema
- Diagnostic schema

The refactoring only reorganizes service layer code, not database structure.

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: File Size Compliance

_For any_ refactored service file in the diagnostic services folder, the line count (including comments, imports, and whitespace) should not exceed 500 lines, and at least 90% of service files should be under 400 lines.

**Validates: Requirements 1.1, 1.2**

### Property 2: Method Signature Preservation

_For any_ public method in a refactored service, the method signature (name, parameters, parameter types, and return type) should be identical to the original service method.

**Validates: Requirements 3.1, 3.2**

### Property 3: Behavioral Equivalence

_For any_ input to a refactored service method, the output and side effects should be identical to the original service method implementation.

**Validates: Requirements 4.3, 4.5**

### Property 4: Error Handling Preservation

_For any_ input that caused an error in the original service, the refactored service should throw an error with the same type, message, and context.

**Validates: Requirements 3.3, 15.1, 15.3, 15.4**

### Property 5: Facade Delegation Pattern

_For any_ orchestrator service method, it should delegate to one or more specialized services rather than implementing business logic directly.

**Validates: Requirements 3.5**

### Property 6: Transaction Boundary Preservation

_For any_ database operation that was atomic in the original service, the refactored service should maintain the same atomicity guarantees.

**Validates: Requirements 4.4, 12.3**

### Property 7: Service Layer Pattern Compliance

_For any_ new service created during refactoring, it should be implemented as a TypeScript class with static methods, and methods requiring database access should accept tenant context as a parameter and use the database client from that context.

**Validates: Requirements 5.1, 5.2, 5.3**

### Property 8: Error Pattern Consistency

_For any_ new service created during refactoring, its error handling patterns (error types, error construction, error propagation) should match the patterns used in existing services.

**Validates: Requirements 5.4, 15.2, 15.5**

### Property 9: Code Duplication Reduction

_For any_ utility function extracted during refactoring, it should eliminate duplicate code across multiple services, follow the naming pattern `{domain}-utils.ts`, be pure (without side effects) where possible, and accept tenant context as a parameter when needed.

**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 9.5**

### Property 10: Test Coverage Maintenance

_For any_ refactored service, the test coverage percentage should be equal to or greater than the original service, with tests distributed appropriately across specialized services and orchestrators.

**Validates: Requirements 11.2, 11.3, 11.4, 11.5**

### Property 11: Query Efficiency Preservation

_For any_ database query in a refactored service, the query execution plan and number of database round trips should be equivalent to the original service, with no N+1 query patterns introduced.

**Validates: Requirements 12.1, 12.5**

### Property 12: Performance Overhead Minimization

_For any_ refactored service method, the execution time should not increase by more than 5% compared to the original implementation.

**Validates: Requirements 12.2**

### Property 13: Import Resolution Correctness

_For any_ file in the codebase after refactoring, all import statements should resolve correctly with no broken imports, follow project conventions, and barrel exports should include all new services.

**Validates: Requirements 14.1, 14.2, 14.3, 14.5**

## Error Handling

### Error Preservation Strategy

All error handling from original services must be preserved exactly:

1. **Error Types**: Use the same error classes (e.g., `ValidationError`, `NotFoundError`)
2. **Error Messages**: Preserve exact error message text for consistency
3. **Error Context**: Maintain error metadata (codes, status codes, additional context)
4. **Stack Traces**: Ensure stack traces propagate correctly through orchestrator layers

### Error Handling in Orchestrators

When orchestrators delegate to specialized services:

```typescript
export class HomeCollectionOrchestratorService {
  static async bookSlot(tenantContext, params) {
    try {
      // Delegate to specialized services
      const slot = await HomeCollectionSlotService.findSlotById(
        tenantContext,
        params.slotId,
      );

      if (!slot) {
        // Preserve original error behavior
        throw new NotFoundError("Slot not found");
      }

      const appointment = await HomeCollectionAppointmentService.create(
        tenantContext,
        params,
      );
      await HomeCollectionSlotService.updateSlot(tenantContext, slot.id, {
        status: "BOOKED",
      });

      return appointment;
    } catch (error) {
      // Errors from specialized services propagate unchanged
      throw error;
    }
  }
}
```

### Transaction Error Handling

Maintain transaction rollback behavior:

```typescript
// Original transaction pattern (preserve this)
await tenantContext.db.$transaction(async (tx) => {
  const order = await tx.labOrder.create({ data: orderData });
  await tx.labOrderItem.createMany({ data: items });

  if (validationFails) {
    throw new ValidationError("Order validation failed"); // Rolls back transaction
  }

  return order;
});
```

## Testing Strategy

### Dual Testing Approach

The refactoring requires both unit tests and property-based tests to ensure correctness:

**Unit Tests**:

- Test specific examples of service behavior
- Test edge cases (empty inputs, boundary conditions)
- Test error conditions (invalid inputs, missing data)
- Test integration between orchestrators and specialized services
- Verify existing tests continue to pass

**Property-Based Tests**:

- Verify universal properties across all inputs
- Test behavioral equivalence between original and refactored services
- Test signature preservation
- Test error handling consistency
- Minimum 100 iterations per property test

### Property-Based Testing Configuration

Use **fast-check** library (already in use in super-admin app):

```typescript
import fc from "fast-check";

/**
 * Feature: diagnostic-services-refactoring, Property 2: Method Signature Preservation
 *
 * Verifies that refactored service methods have identical signatures to original methods
 */
describe("HomeCollectionService signature preservation", () => {
  it("should preserve getAvailableSlots signature", () => {
    fc.assert(
      fc.property(
        fc.record({
          tenantId: fc.string(),
          date: fc.date(),
          serviceArea: fc.string(),
        }),
        async (params) => {
          // Both should accept same parameters and return same structure
          const originalResult =
            await OriginalHomeCollectionService.getAvailableSlots(params);
          const refactoredResult =
            await HomeCollectionOrchestratorService.getAvailableSlots(params);

          // Verify return type structure matches
          expect(typeof originalResult).toBe(typeof refactoredResult);
          expect(Array.isArray(originalResult)).toBe(
            Array.isArray(refactoredResult),
          );
        },
      ),
      { numRuns: 100 },
    );
  });
});
```

### Testing Phases

**Phase 1: Pre-Refactoring Baseline**

1. Run all existing tests and record results
2. Measure test coverage for services to be refactored
3. Document any failing tests (to be fixed separately)

**Phase 2: During Refactoring**

1. Create unit tests for each new specialized service
2. Create property-based tests for behavioral equivalence
3. Run tests continuously during development
4. Verify orchestrator delegates correctly

**Phase 3: Post-Refactoring Validation**

1. Run all original tests - must pass without modification
2. Run new property-based tests - must pass
3. Measure test coverage - must be equal or higher
4. Run integration tests with API routes

### Test Organization

```
packages/services/src/diagnostic/
├── home-collection/
│   ├── __tests__/
│   │   ├── home-collection-slot.service.test.ts
│   │   ├── home-collection-appointment.service.test.ts
│   │   ├── home-collection-orchestrator.service.test.ts
│   │   └── home-collection-behavioral-equivalence.property.test.ts
│   ├── home-collection-slot.service.ts
│   ├── home-collection-appointment.service.ts
│   └── home-collection-orchestrator.service.ts
```

### Critical Test Cases

1. **Backward Compatibility**: Original API calls work unchanged
2. **Transaction Integrity**: Multi-step operations remain atomic
3. **Error Propagation**: Errors from specialized services propagate correctly
4. **Performance**: No significant performance degradation
5. **Concurrent Operations**: Thread-safety maintained

## Implementation Phases

### Phase 1: Home Collection Service (Pilot)

This is the pilot refactoring to establish patterns:

1. **Analysis**: Analyze current home-collection-service.ts structure
2. **Create Specialized Services**: Create 5 specialized services
3. **Create Orchestrator**: Create facade maintaining original API
4. **Update Tests**: Distribute tests to specialized services
5. **Validate**: Run all tests, verify backward compatibility
6. **Document**: Document patterns for other services

**Success Criteria**:

- All existing tests pass
- File sizes under 400 lines
- No breaking changes to API routes
- Property tests pass

### Phase 2: Critical Services (Parallel Refactoring)

Apply proven patterns to remaining critical services:

1. Lab Order Service (1257 lines)
2. Imaging Order Service (1118 lines)
3. Unified Appointment Service (1085 lines)
4. User Schedule Service (1078 lines)
5. Capacity Service (1012 lines)

Each service follows the same pattern as Phase 1.

### Phase 3: Medium Services (Selective Refactoring)

Review and refactor only services with clear responsibility boundaries:

1. Analyze each service for responsibility separation
2. Refactor only if clear boundaries exist
3. Leave cohesive services as-is

### Phase 4: Cleanup and Optimization

1. Extract common utilities
2. Update documentation
3. Remove deprecated code (if orchestrators fully replace originals)
4. Final performance validation

## Migration Strategy

### Incremental Migration

To ensure zero downtime:

1. **Create New Services**: Add specialized services alongside original
2. **Create Orchestrator**: Implement facade delegating to specialized services
3. **Test Orchestrator**: Verify orchestrator maintains original behavior
4. **Switch Imports**: Update imports to use orchestrator (or keep original name)
5. **Monitor**: Watch for errors in production
6. **Remove Original**: Optionally remove original implementation after validation period

### Rollback Plan

If issues arise:

1. **Keep Original Code**: Don't delete original service until fully validated
2. **Feature Flags**: Use environment variables to switch between implementations
3. **Quick Rollback**: Revert imports to original service if needed

### Import Management

**Option 1: Keep Original Name (Recommended)**

```typescript
// Original file: home-collection-service.ts
// Rename to: home-collection-orchestrator.service.ts
// Create new: home-collection-service.ts (exports orchestrator)

export { HomeCollectionOrchestratorService as HomeCollectionService } from "./home-collection-orchestrator.service";
```

**Option 2: Update All Imports**

```typescript
// Update all files importing HomeCollectionService
import { HomeCollectionOrchestratorService } from "@healthai/services";
```

Option 1 is preferred for zero breaking changes.

## Refactoring Workflow

### Pre-Refactoring Analysis (Required)

Before refactoring any service, perform this analysis:

1. **Method Inventory**:
   - List all public methods
   - Identify method responsibilities
   - Group methods by domain concept

2. **Dependency Analysis**:
   - Find all files importing the service
   - Identify API routes using the service
   - Map database operations and transactions

3. **Impact Assessment**:
   - Estimate affected files
   - Identify potential risks
   - Plan testing strategy

4. **Refactoring Plan**:
   - Propose specialized service structure
   - Define orchestrator responsibilities
   - Outline file organization

5. **Approval Gate**: Present analysis and wait for explicit approval

### Refactoring Execution

After approval:

1. Create specialized service files
2. Move methods to appropriate services
3. Extract shared utilities
4. Create orchestrator service
5. Write tests for specialized services
6. Write property tests for behavioral equivalence
7. Run all tests
8. Update imports if needed
9. Validate with integration tests

### Post-Refactoring Validation

1. Run full test suite
2. Verify file size compliance
3. Check test coverage
4. Review code quality metrics
5. Document changes

## Success Metrics

1. **File Size**: 0 files > 500 lines, 90%+ files < 400 lines
2. **Test Pass Rate**: 100% of existing tests pass
3. **Test Coverage**: Equal or higher than before
4. **Performance**: < 5% overhead in refactored services
5. **Code Quality**: Reduced cognitive complexity per file
6. **Maintainability**: Improved developer feedback (subjective)

## Risks and Mitigations

### Risk 1: Breaking Changes

**Mitigation**: Use facade pattern, maintain original API, comprehensive testing

### Risk 2: Performance Degradation

**Mitigation**: Measure performance, optimize delegation, maintain transaction boundaries

### Risk 3: Test Maintenance Burden

**Mitigation**: Distribute tests logically, use property-based tests for comprehensive coverage

### Risk 4: Incomplete Refactoring

**Mitigation**: Phased approach, pilot with home collection service, document patterns

### Risk 5: Developer Confusion

**Mitigation**: Clear documentation, consistent patterns, training on new structure
