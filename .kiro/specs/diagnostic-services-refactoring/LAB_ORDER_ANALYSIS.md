# Lab Order Service - Analysis Report

## Executive Summary

**File**: `packages/services/src/diagnostic/lab-order-service.ts`
**Current Size**: 1,257 lines
**Status**: ⚠️ CRITICAL - Exceeds 500-line limit by 757 lines (251% over)
**Complexity**: HIGH - Multiple responsibilities mixed together

## Method Inventory

Based on code analysis, the service contains **20+ methods** grouped by responsibility:

### Group 1: Order Creation (3 methods, ~240 lines)

1. **createEmptyOrder** (~85 lines)
   - Creates placeholder order with no items
   - Generates order number and queue token
   - Transaction-based for atomicity
2. **createOrder** (~140 lines)
   - Main order creation with items
   - Handles test and package items
   - Generates order number and queue token
   - Calculates amounts (total, GST, net)
   - Creates order items
   - Transaction-based
3. **generateBarcode** (~40 lines)
   - Generates unique barcode for samples
   - Format: SMPL-{timestamp}-{random}

### Group 2: Sample Collection (4 methods, ~280 lines)

4. **collectSample** (~80 lines)
   - Complete sample collection workflow
   - Creates sample tracking record
   - Updates order status
   - Transaction-based
5. **createSampleTracking** (~30 lines)
   - DEPRECATED - Creates sample tracking record
   - Replaced by collectSample
6. **collectSamples** (~185 lines)
   - Batch sample collection
   - Validates barcodes (no duplicates)
   - Creates multiple sample tracking records
   - Updates order status
   - Chain of custody tracking
   - Transaction-based
7. **saveCollectionProgress** (~85 lines)
   - Saves partial collection progress
   - Updates sample tracking records
   - Allows resuming interrupted collections

### Group 3: Sample Status Updates (1 method, ~70 lines)

8. **updateSampleStatus** (~70 lines)
   - Updates sample lifecycle status
   - Validates status transitions
   - Updates chain of custody

### Group 4: Order Queries (5 methods, ~180 lines)

9. **getMostRecentOrderForPatient** (~55 lines)
   - Gets latest order for a patient
   - Includes patient, items, and sample tracking
10. **getLabOrders** (~70 lines)
    - Lists orders with filtering
    - Supports status, date range, patient search
    - Pagination support
    - Includes patient and items
11. **getLabOrderById** (~40 lines)
    - Gets single order by ID
    - Includes patient, items, sample tracking
12. **getOrderById** (~5 lines)
    - DEPRECATED - Alias for getLabOrderById
13. **getOrdersByPatient** (~15 lines)
    - Gets all orders for a patient
    - Includes items

### Group 5: Order Status Management (7 methods, ~140 lines)

14. **updateOrderStatus** (~20 lines)
    - Generic status update
15. **markSampleCollectionStarted** (~18 lines)
    - Sets status to "collecting"
    - Records timestamp
16. **markSampleCollected** (~18 lines)
    - Sets status to "collected"
    - Records timestamp
17. **markProcessingStarted** (~18 lines)
    - Sets status to "processing"
    - Records timestamp
18. **markProcessingCompleted** (~18 lines)
    - Sets status to "processed"
    - Records timestamp
19. **markResultsVerified** (~18 lines)
    - Sets status to "verified"
    - Records timestamp
20. **markResultsReleased** (~18 lines)
    - Sets status to "released"
    - Records timestamp

### Group 6: Order Modification (3 methods, ~230 lines)

21. **updateLabOrderTests** (~115 lines)
    - Updates order items (add/remove tests)
    - Recalculates amounts
    - Validates order status
    - Transaction-based
22. **cancelLabOrder** (~60 lines)
    - Cancels order
    - Validates cancellable status
    - Records cancellation reason
    - Transaction-based
23. **deleteLabOrder** (~105 lines)
    - Hard deletes order
    - Deletes items and sample tracking
    - Transaction-based
    - Validates deletable status

## Responsibility Analysis

### Primary Responsibilities Identified:

1. **Order Creation & Lifecycle** (createOrder, createEmptyOrder, generateBarcode)
   - Order number generation
   - Queue token generation
   - Amount calculations
   - Item management

2. **Sample Collection & Tracking** (collectSample, collectSamples, saveCollectionProgress)
   - Barcode generation and validation
   - Sample tracking record creation
   - Chain of custody management
   - Collection progress tracking

3. **Status Management** (7 mark\* methods, updateOrderStatus)
   - Status transitions
   - Timestamp recording
   - Workflow progression

4. **Order Queries** (getLabOrders, getLabOrderById, etc.)
   - Filtering and pagination
   - Data retrieval with relations
   - Patient-specific queries

5. **Order Modification** (updateLabOrderTests, cancelLabOrder, deleteLabOrder)
   - Test addition/removal
   - Amount recalculation
   - Order cancellation
   - Order deletion

## Complexity Metrics

### Transaction Usage:

- **7 methods use transactions** (critical for atomicity)
  - createEmptyOrder
  - createOrder
  - collectSample
  - collectSamples
  - updateLabOrderTests
  - cancelLabOrder
  - deleteLabOrder

### Database Operations:

- **Complex queries**: 5+ methods with joins and filtering
- **Batch operations**: collectSamples handles multiple samples
- **Validation logic**: Barcode uniqueness, status transitions

### Business Logic:

- **Amount calculations**: GST, totals, net amounts
- **Queue token generation**: Date-based, sequential numbering
- **Chain of custody**: Metadata tracking for samples
- **Status validation**: Allowed transitions, cancellable states

## Shared Utilities Identified

### Potential Utility Functions:

1. **generateOrderNumber()** - Order number generation logic
2. **generateQueueToken()** - Queue token generation with locking
3. **calculateAmounts()** - GST and total calculations
4. **validateBarcodeUniqueness()** - Barcode duplicate checking
5. **validateStatusTransition()** - Status transition validation
6. **buildChainOfCustody()** - Chain of custody object creation

## Dependencies

### Internal Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes` from `@healthai/database`

### External Service Dependencies:

- None identified (self-contained)

### Database Models Used:

- `labOrder` (primary)
- `labOrderItem` (related)
- `sampleTracking` (related)
- `patient` (joined)
- `labTest` (joined)
- `testPackage` (joined)

## Issues & Technical Debt

### Current Issues:

1. **File size**: 1,257 lines (251% over 500-line limit)
2. **Mixed responsibilities**: Order creation, sample tracking, status management all in one file
3. **Deprecated methods**: createSampleTracking, getOrderById should be removed
4. **Duplicate logic**: 7 mark\* methods have similar structure
5. **Complex transactions**: Some methods have nested logic that could be extracted

### Refactoring Opportunities:

1. **Extract status management**: 7 mark\* methods into StatusService
2. **Extract sample collection**: 4 methods into SampleCollectionService
3. **Extract order queries**: 5 methods into OrderQueryService
4. **Extract order creation**: 3 methods into OrderCreationService
5. **Extract order modification**: 3 methods into OrderModificationService
6. **Create utilities**: Extract common logic (number generation, calculations)

## Proposed Service Structure

### Recommended Split (6 services + utils):

1. **LabOrderCreationService** (~250 lines)
   - createOrder
   - createEmptyOrder
   - generateBarcode
   - Helper: generateOrderNumber
   - Helper: generateQueueToken
   - Helper: calculateAmounts

2. **LabOrderQueryService** (~200 lines)
   - getLabOrders
   - getLabOrderById
   - getOrdersByPatient
   - getMostRecentOrderForPatient

3. **LabOrderStatusService** (~180 lines)
   - updateOrderStatus
   - markSampleCollectionStarted
   - markSampleCollected
   - markProcessingStarted
   - markProcessingCompleted
   - markResultsVerified
   - markResultsReleased
   - Helper: validateStatusTransition

4. **LabOrderSampleService** (~300 lines)
   - collectSample
   - collectSamples
   - saveCollectionProgress
   - updateSampleStatus
   - Helper: validateBarcodeUniqueness
   - Helper: buildChainOfCustody

5. **LabOrderModificationService** (~250 lines)
   - updateLabOrderTests
   - cancelLabOrder
   - deleteLabOrder

6. **LabOrderOrchestratorService** (~200 lines)
   - Facade maintaining original API
   - All 23 methods as simple delegates

7. **lab-order-utils.ts** (~100 lines)
   - Pure utility functions
   - Number generation
   - Amount calculations
   - Validation helpers

### Estimated File Sizes:

| File                              | Estimated Lines | Status               |
| --------------------------------- | --------------- | -------------------- |
| lab-order-creation.service.ts     | 250             | ✅ Under 400         |
| lab-order-query.service.ts        | 200             | ✅ Under 400         |
| lab-order-status.service.ts       | 180             | ✅ Under 400         |
| lab-order-sample.service.ts       | 300             | ✅ Under 400         |
| lab-order-modification.service.ts | 250             | ✅ Under 400         |
| lab-order-orchestrator.service.ts | 200             | ✅ Under 400         |
| lab-order-utils.ts                | 100             | ✅ Under 400         |
| **Total**                         | **1,480**       | ✅ vs 1,257 original |
| **Average per file**              | **211**         | ✅ Well under 400    |
| **Max file size**                 | **300**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 400 lines ✅

## Risk Assessment

### High-Risk Areas:

1. **Transaction Boundaries** (7 methods)
   - Risk: Breaking atomicity
   - Mitigation: Copy exact transaction code, preserve all steps

2. **Queue Token Generation** (createOrder, createEmptyOrder)
   - Risk: Race conditions, duplicate tokens
   - Mitigation: Preserve FOR UPDATE locking mechanism

3. **Amount Calculations** (createOrder, updateLabOrderTests)
   - Risk: Incorrect GST or total calculations
   - Mitigation: Extract to utility, add unit tests

4. **Barcode Validation** (collectSamples)
   - Risk: Duplicate barcodes across orders
   - Mitigation: Preserve exact validation logic

5. **Status Transitions** (all mark\* methods)
   - Risk: Invalid state changes
   - Mitigation: Extract validation to utility

### Medium-Risk Areas:

1. **Complex Queries** (getLabOrders, getMostRecentOrderForPatient)
   - Risk: Breaking filtering logic
   - Mitigation: Copy exact WHERE clauses

2. **Chain of Custody** (collectSamples)
   - Risk: Missing metadata
   - Mitigation: Preserve exact object structure

### Low-Risk Areas:

1. **Simple Queries** (getLabOrderById, getOrdersByPatient)
   - Risk: Minimal
   - Mitigation: Standard CRUD operations

2. **Deprecated Methods** (createSampleTracking, getOrderById)
   - Risk: None (can be removed)
   - Mitigation: Remove during refactoring

## Success Criteria

- [ ] All 7 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] All 7 transactions preserved exactly
- [ ] Queue token generation logic preserved (FOR UPDATE)
- [ ] Amount calculation logic preserved
- [ ] Barcode validation logic preserved
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated

## Next Steps

1. ✅ Analysis complete
2. ⏭️ Perform dependency analysis (Task 6.2)
3. ⏭️ Create detailed refactoring plan (Task 6.3)
4. ⏭️ Present for approval (Task 6.4)
5. ⏭️ Begin implementation (Task 7)

## Notes

- **Deprecated methods**: Remove createSampleTracking and getOrderById during refactoring
- **Status methods**: Consider consolidating 7 mark\* methods into a single updateStatus method with status parameter
- **Queue tokens**: Critical to preserve FOR UPDATE locking to prevent race conditions
- **Transactions**: 7 methods use transactions - must preserve exact boundaries
- **Chain of custody**: Complex object structure - must preserve all fields
