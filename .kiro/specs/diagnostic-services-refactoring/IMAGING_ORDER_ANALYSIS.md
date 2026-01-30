# Imaging Order Service - Analysis Report

## Executive Summary

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`
**Current Size**: 1,238 lines
**Status**: ⚠️ CRITICAL - Exceeds 500-line limit by 738 lines (248% over)
**Complexity**: HIGH - Multiple responsibilities mixed together

## Method Inventory

Based on code analysis, the service contains **26 methods** grouped by responsibility:

### Group 1: Order Creation (3 methods, ~220 lines)

1. **generateOrderNumber** (~5 lines) - PRIVATE
   - Generates unique order number
   - Format: IMG-{timestamp}-{random}

2. **createOrder** (~180 lines)
   - Main order creation with items
   - Generates order number and queue token
   - Calculates total amount
   - Creates order items
   - Auto-creates commission ledger
   - Transaction-based with advisory lock

3. **createImagingOrder** (~30 lines)
   - Alias for createOrder
   - Maintains naming consistency

### Group 2: Order Queries (7 methods, ~280 lines)

4. **getImagingOrders** (~110 lines)
   - Lists orders with filtering and pagination
   - Supports status, patient, date range, search filters
   - Returns paginated results with metadata

5. **getImagingOrderById** (~20 lines)
   - Gets single order by ID
   - Includes items, patient, referring provider

6. **getOrderById** (~5 lines)
   - DEPRECATED - Alias for getImagingOrderById

7. **getOrdersByPatient** (~15 lines)
   - Gets all orders for a patient
   - Includes items

8. **getOrdersByStatus** (~15 lines)
   - Gets orders by status
   - Includes items and patient

9. **getActiveQueue** (~30 lines)
   - Gets scheduled and in-progress orders
   - Orders by priority then FIFO

10. **getOrderWithDetails** (~20 lines)
    - Gets order with full details
    - Includes service information

### Group 3: Status Management (4 methods, ~80 lines)

11. **updateOrderStatus** (~20 lines)
    - Generic status update
    - Validates tenant ownership

12. **markImagingStarted** (~15 lines)
    - Sets status to "in_progress"
    - Records imagingStartedAt timestamp

13. **markImagingCompleted** (~15 lines)
    - Records imagingCompletedAt timestamp

14. **markReportStarted** (~15 lines)
    - Records reportStartedAt timestamp

### Group 4: Report Management (2 methods, ~100 lines)

15. **uploadReport** (~25 lines)
    - Uploads imaging report
    - Sets findings, impression, images
    - Sets status to "completed"

16. **updateImagingOrder** (~75 lines)
    - Updates order status and report data
    - Automatically sets workflow timestamps
    - Handles status transitions

### Group 5: Order Modification (2 methods, ~150 lines)

17. **cancelImagingOrder** (~70 lines)
    - **TRANSACTION**: Order status + payment updates
    - Validates cancellable status
    - Updates payment records to "REFUNDED"

18. **deleteImagingOrder** (~80 lines)
    - **TRANSACTION**: Order + items + history deletion
    - Validates deletable status (scheduled only)
    - Deletes in correct order (foreign keys)

### Group 6: Verification Workflow (5 methods, ~280 lines)

19. **getVerificationQueue** (~70 lines)
    - Gets orders awaiting verification/release
    - Includes submitter information
    - Orders by priority then oldest first

20. **verifyReport** (~40 lines)
    - Changes status from "draft" to "verified"
    - Validates report completeness

21. **rejectReport** (~80 lines)
    - **TRANSACTION**: History + order status update
    - Reverts status to "completed"
    - Clears report data
    - Creates history record

22. **releaseReport** (~90 lines)
    - **TRANSACTION**: Status + commission + appointment sync
    - Changes status from "verified" to "released"
    - Updates commission ledger
    - Syncs appointment status

23. **getOrderHistory** (~60 lines)
    - Gets order history records
    - Transforms user IDs to names

## Responsibility Analysis

### Primary Responsibilities Identified:

1. **Order Creation & Lifecycle** (createOrder, createImagingOrder, generateOrderNumber)
   - Order number generation
   - Queue token generation with advisory lock
   - Amount calculations
   - Item management
   - Commission ledger creation

2. **Order Queries** (7 methods)
   - Filtering and pagination
   - Data retrieval with relations
   - Patient-specific queries
   - Status-based queries
   - Active queue management

3. **Status Management** (4 mark\* methods, updateOrderStatus, updateImagingOrder)
   - Status transitions
   - Timestamp recording
   - Workflow progression

4. **Report Management** (uploadReport, updateImagingOrder)
   - Report upload
   - Findings and impression
   - Image URLs and DICOM
   - Workflow timestamps

5. **Order Modification** (cancelImagingOrder, deleteImagingOrder)
   - Order cancellation
   - Order deletion
   - Payment updates

6. **Verification Workflow** (5 methods)
   - Verification queue
   - Report verification
   - Report rejection
   - Report release
   - History tracking

## Complexity Metrics

### Transaction Usage:

- **4 methods use transactions** (critical for atomicity)
  - createOrder (with advisory lock)
  - cancelImagingOrder
  - deleteImagingOrder
  - rejectReport
  - releaseReport

### Database Operations:

- **Complex queries**: 7+ methods with joins and filtering
- **Advisory locks**: createOrder uses PostgreSQL advisory locks
- **Batch operations**: Multiple related record updates

### Business Logic:

- **Amount calculations**: Total amount from items
- **Queue token generation**: Date-based, sequential numbering with advisory lock
- **Commission ledger**: Auto-creation and status updates
- **Workflow timestamps**: Automatic timestamp management
- **Verification workflow**: Draft → Verified → Released
- **History tracking**: Audit trail for status changes

## Shared Utilities Identified

### Potential Utility Functions:

1. **generateOrderNumber()** - Order number generation logic
2. **calculateTotalAmount()** - Sum of item prices
3. **buildWhereClause()** - Query filter construction
4. **transformUserIds()** - User ID to name transformation

## Dependencies

### Internal Dependencies:

- `getDiagnosticTenantContext` from `@healthai/database`
- `DiagnosticTypes` from `@healthai/database`
- `getTokenLockId` from `./token-lock-helper`
- `UnifiedAppointmentService` (dynamic import)

### External Service Dependencies:

- UnifiedAppointmentService for appointment sync

### Database Models Used:

- `imagingOrder` (primary)
- `imagingOrderItem` (related)
- `imagingOrderHistory` (related)
- `patient` (joined)
- `referringProvider` (joined)
- `service` (joined)
- `payment` (related)
- `commissionLedger` (related)
- `appointment` (related)
- `user` (for name lookups)

## Issues & Technical Debt

### Current Issues:

1. **File size**: 1,238 lines (248% over 500-line limit)
2. **Mixed responsibilities**: Order creation, queries, status, reports, verification all in one file
3. **Deprecated method**: getOrderById should be removed
4. **Duplicate logic**: 4 mark\* methods have similar structure
5. **User name lookups**: Repeated pattern in multiple methods

### Refactoring Opportunities:

1. **Extract order creation**: 3 methods into CreationService
2. **Extract order queries**: 7 methods into QueryService
3. **Extract status management**: 4 methods into StatusService
4. **Extract report management**: 2 methods into ReportService
5. **Extract verification workflow**: 5 methods into VerificationService
6. **Extract order modification**: 2 methods into ModificationService
7. **Create utilities**: Extract common logic (number generation, user lookups)

## Proposed Service Structure

### Recommended Split (6 services + utils):

1. **ImagingOrderCreationService** (~220 lines)
   - createOrder
   - createImagingOrder
   - generateOrderNumber (private)
   - Helper: calculateTotalAmount

2. **ImagingOrderQueryService** (~280 lines)
   - getImagingOrders
   - getImagingOrderById
   - getOrdersByPatient
   - getOrdersByStatus
   - getActiveQueue
   - getOrderWithDetails

3. **ImagingOrderStatusService** (~100 lines)
   - updateOrderStatus
   - markImagingStarted
   - markImagingCompleted
   - markReportStarted

4. **ImagingOrderReportService** (~180 lines)
   - uploadReport
   - updateImagingOrder

5. **ImagingOrderVerificationService** (~280 lines)
   - getVerificationQueue
   - verifyReport
   - rejectReport
   - releaseReport
   - getOrderHistory

6. **ImagingOrderModificationService** (~150 lines)
   - cancelImagingOrder
   - deleteImagingOrder

7. **ImagingOrderOrchestratorService** (~250 lines)
   - Facade maintaining original API
   - All 26 methods as simple delegates

8. **imaging-order-utils.ts** (~80 lines)
   - Pure utility functions
   - Number generation
   - Amount calculations
   - User name lookups

### Estimated File Sizes:

| File                                  | Estimated Lines | Status               |
| ------------------------------------- | --------------- | -------------------- |
| imaging-order-creation.service.ts     | 220             | ✅ Under 400         |
| imaging-order-query.service.ts        | 280             | ✅ Under 400         |
| imaging-order-status.service.ts       | 100             | ✅ Under 400         |
| imaging-order-report.service.ts       | 180             | ✅ Under 400         |
| imaging-order-verification.service.ts | 280             | ✅ Under 400         |
| imaging-order-modification.service.ts | 150             | ✅ Under 400         |
| imaging-order-orchestrator.service.ts | 250             | ✅ Under 400         |
| imaging-order-utils.ts                | 80              | ✅ Under 400         |
| **Total**                             | **1,540**       | ✅ vs 1,238 original |
| **Average per file**                  | **193**         | ✅ Well under 400    |
| **Max file size**                     | **280**         | ✅ Under 500 limit   |

**Compliance**: 100% of files under 400 lines ✅

## Risk Assessment

### High-Risk Areas:

1. **Advisory Lock Usage** (createOrder)
   - Risk: Breaking race condition prevention
   - Mitigation: Preserve exact advisory lock logic

2. **Transaction Boundaries** (4 methods)
   - Risk: Breaking atomicity
   - Mitigation: Copy exact transaction code, preserve all steps

3. **Commission Ledger** (createOrder, releaseReport)
   - Risk: Breaking commission tracking
   - Mitigation: Preserve exact commission logic

4. **Appointment Sync** (releaseReport)
   - Risk: Breaking appointment status sync
   - Mitigation: Preserve exact sync logic

### Medium-Risk Areas:

1. **Verification Workflow** (5 methods)
   - Risk: Breaking draft → verified → released flow
   - Mitigation: Preserve exact status transitions

2. **History Tracking** (rejectReport, getOrderHistory)
   - Risk: Missing audit trail
   - Mitigation: Preserve exact history creation

3. **User Name Lookups** (getVerificationQueue, getOrderHistory)
   - Risk: Breaking display logic
   - Mitigation: Extract to utility, preserve pattern

### Low-Risk Areas:

1. **Simple Queries** (getImagingOrderById, getOrdersByPatient)
   - Risk: Minimal
   - Mitigation: Standard CRUD operations

2. **Deprecated Method** (getOrderById)
   - Risk: None (can be removed or kept for compatibility)
   - Mitigation: Remove or delegate to getImagingOrderById

## Success Criteria

- [ ] All 8 files created
- [ ] All files under 500 lines (target: under 400)
- [ ] All 4 transactions preserved exactly
- [ ] Advisory lock logic preserved
- [ ] Commission ledger logic preserved
- [ ] Appointment sync logic preserved
- [ ] Verification workflow preserved
- [ ] TypeScript compiles without errors
- [ ] All existing tests pass
- [ ] No broken imports
- [ ] Original file deleted
- [ ] Barrel export updated

## Next Steps

1. ✅ Analysis complete
2. ⏭️ Perform dependency analysis (Task 9.2)
3. ⏭️ Create detailed refactoring plan (Task 9.3)
4. ⏭️ Present for approval (Task 9.4)
5. ⏭️ Begin implementation (Task 10)

## Notes

- **Deprecated method**: getOrderById can be removed or kept for backward compatibility
- **Advisory locks**: Critical to preserve exact lock ID generation and usage
- **Verification workflow**: Complex state machine - must preserve all transitions
- **User lookups**: Repeated pattern - extract to utility function
- **Commission ledger**: Auto-creation and status updates must be preserved
- **Appointment sync**: Dynamic import pattern must be maintained
