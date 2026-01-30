# Unified Appointment Service - Analysis

## Executive Summary

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`
**Current Size**: 1,201 lines
**Complexity**: High - Handles multiple appointment types and workflows
**Recommendation**: Refactor into specialized services

## Service Overview

The UnifiedAppointmentService is a comprehensive service that handles all appointment-related operations across three booking types:

- Walk-in appointments
- Scheduled appointments
- Home collection appointments

It integrates with multiple other services (CapacityService, LabOrderService, ImagingOrderService, HomeCollectionService, PaymentService) and manages complex workflows.

## Method Inventory

### Total Methods: 13

#### 1. **createAppointment** (~370 lines)

- **Complexity**: Very High
- **Responsibility**: Appointment creation with order creation
- **Key Logic**:
  - Validates booking type requirements
  - Calculates payment amounts and status
  - Generates appointment number
  - Stores tests in chiefComplaint for scheduled appointments
  - Reserves capacity blocks
  - Books home collection slots
  - Creates lab/imaging orders for walk-in and home collection
- **Dependencies**: CapacityService, HomeCollectionService, LabOrderService, ImagingOrderService
- **Transaction**: No (but calls services that use transactions)

#### 2. **getAvailableSlotsGeneric** (~30 lines)

- **Complexity**: Low
- **Responsibility**: Get available slots without test information
- **Key Logic**: Queries capacity blocks and transforms to slot format
- **Dependencies**: CapacityService

#### 3. **getAvailableSlotsForTest** (~50 lines)

- **Complexity**: Medium
- **Responsibility**: Get available slots for specific test with constraints
- **Key Logic**:
  - Gets test constraints (fasting, duration, timing)
  - Filters capacity blocks by constraints
- **Dependencies**: LabTestService, ImagingServiceService, CapacityService

#### 4. **generateAppointmentNumber** (~15 lines, private)

- **Complexity**: Low
- **Responsibility**: Generate unique appointment number
- **Key Logic**: Timestamp-based number generation
- **Dependencies**: None

#### 5. **rescheduleAppointment** (~70 lines)

- **Complexity**: Medium
- **Responsibility**: Reschedule appointment with capacity management
- **Key Logic**:
  - Validates new capacity block
  - Releases old capacity
  - Reserves new capacity
  - Updates appointment
- **Dependencies**: CapacityService
- **Transaction**: No (but should be)

#### 6. **cancelAppointment** (~40 lines)

- **Complexity**: Low
- **Responsibility**: Cancel appointment and release capacity
- **Key Logic**:
  - Releases capacity
  - Updates appointment status
- **Dependencies**: CapacityService

#### 7. **confirmAppointment** (~15 lines)

- **Complexity**: Low
- **Responsibility**: Confirm appointment (Voice Agent)
- **Key Logic**: Simple status update
- **Dependencies**: None

#### 8. **findActiveAppointmentByPhone** (~25 lines)

- **Complexity**: Low
- **Responsibility**: Find active appointment by phone (Voice Agent)
- **Key Logic**: Query by phone and status
- **Dependencies**: None

#### 9. **checkInAppointment** (~150 lines)

- **Complexity**: High
- **Responsibility**: Check in appointment and create orders
- **Key Logic**:
  - Parses tests from chiefComplaint
  - Creates lab order for lab tests
  - Creates imaging order for imaging tests
  - Updates appointment status
- **Dependencies**: LabOrderService, ImagingOrderService
- **Transaction**: Yes (wraps all operations)

#### 10. **getAppointments** (~60 lines)

- **Complexity**: Medium
- **Responsibility**: Get appointments with filters
- **Key Logic**: Builds where clause with multiple filters
- **Dependencies**: None

#### 11. **getAppointmentById** (~30 lines)

- **Complexity**: Low
- **Responsibility**: Get single appointment by ID
- **Key Logic**: Simple query with includes
- **Dependencies**: None

#### 12. **syncAppointmentStatusFromOrder** (~60 lines)

- **Complexity**: Medium
- **Responsibility**: Sync appointment status when order status changes
- **Key Logic**:
  - Maps order status to appointment status
  - Updates appointment status and completedAt
- **Dependencies**: None

#### 13. **processPayment** (~80 lines)

- **Complexity**: Medium
- **Responsibility**: Process payment for appointment
- **Key Logic**:
  - Validates appointment and lab order
  - Creates payment via PaymentService
  - Updates lab order and appointment status
- **Dependencies**: PaymentService
- **Transaction**: Yes (wraps all operations)

## Responsibility Analysis

### Primary Responsibilities:

1. **Appointment Creation** (createAppointment)
   - Validation and business rules
   - Payment calculation
   - Capacity reservation
   - Order creation orchestration

2. **Appointment Scheduling** (getAvailableSlotsGeneric, getAvailableSlotsForTest)
   - Slot availability queries
   - Test constraint filtering

3. **Appointment Lifecycle** (rescheduleAppointment, cancelAppointment, confirmAppointment)
   - Status transitions
   - Capacity management

4. **Appointment Queries** (getAppointments, getAppointmentById, findActiveAppointmentByPhone)
   - Filtering and retrieval

5. **Check-in Workflow** (checkInAppointment)
   - Order creation
   - Status updates

6. **Status Synchronization** (syncAppointmentStatusFromOrder)
   - Cross-service status updates

7. **Payment Processing** (processPayment)
   - Payment orchestration
   - Status updates

## Complexity Metrics

- **Total Lines**: 1,201
- **Longest Method**: createAppointment (~370 lines)
- **Methods > 100 lines**: 2 (createAppointment, checkInAppointment)
- **Methods with Transactions**: 2 (checkInAppointment, processPayment)
- **External Service Dependencies**: 7 services
- **Database Operations**: Direct Prisma queries throughout

## Shared Utilities

### Potential Utility Functions:

1. **generateAppointmentNumber** - Already private, can be extracted
2. **buildAppointmentWhereClause** - Filter building logic (in getAppointments)
3. **calculatePaymentAmounts** - Payment calculation logic (in createAppointment)
4. **parseStoredTests** - Test parsing from chiefComplaint (in checkInAppointment)

## Transaction Boundaries

### Current Transactions:

1. **checkInAppointment** - Wraps:
   - Appointment retrieval
   - Test parsing
   - Lab order creation
   - Imaging order creation
   - Appointment update
   - Order detail retrieval

2. **processPayment** - Wraps:
   - Appointment retrieval
   - Lab order retrieval
   - Payment creation
   - Lab order update
   - Appointment update

### Missing Transactions:

1. **rescheduleAppointment** - Should wrap:
   - Capacity release
   - Capacity reservation
   - Appointment update

2. **createAppointment** - Partially transactional:
   - Appointment creation is atomic
   - But capacity reservation and order creation are separate
   - Risk: Appointment created but capacity/order fails

## Dependencies

### Services Used:

1. CapacityService - Capacity management
2. HomeCollectionService - Home collection slot booking
3. LabOrderService - Lab order creation
4. ImagingOrderService - Imaging order creation
5. PaymentService - Payment processing
6. LabTestService - Test constraints
7. ImagingServiceService - Imaging service constraints

### Services Using This:

1. API routes (queue/register/route.ts)
2. Exported via barrel export (index.ts)

## Issues and Risks

### High Priority:

1. **createAppointment is too large** (370 lines)
   - Handles too many responsibilities
   - Difficult to test and maintain
   - Should be split into smaller methods

2. **Missing transaction in rescheduleAppointment**
   - Capacity release and reservation should be atomic
   - Risk of inconsistent state

3. **Partial transaction in createAppointment**
   - Appointment creation, capacity reservation, and order creation not atomic
   - Risk of orphaned appointments

### Medium Priority:

1. **Tight coupling with multiple services**
   - Makes testing difficult
   - Changes in dependent services affect this service

2. **Complex business logic in createAppointment**
   - Payment calculation
   - Test storage
   - Order creation orchestration
   - Should be extracted to separate methods

3. **Duplicate test fetching logic**
   - Test name fetching appears in both createAppointment and checkInAppointment
   - Should be extracted to utility

### Low Priority:

1. **Console.log in production code** (syncAppointmentStatusFromOrder)
   - Should use proper logging service

2. **Error handling could be improved**
   - Some methods throw generic errors
   - Should have more specific error types

## Refactoring Considerations

### Should This Service Be Refactored?

**YES** - This service is a good candidate for refactoring because:

1. **Size**: 1,201 lines exceeds the 500-line target
2. **Complexity**: Multiple high-complexity methods
3. **Multiple Responsibilities**: Handles 7 distinct responsibilities
4. **Maintainability**: Large methods make changes risky
5. **Testability**: Tight coupling makes unit testing difficult

### Refactoring Benefits:

1. **Improved Maintainability**: Smaller, focused services easier to understand
2. **Better Testability**: Isolated responsibilities easier to test
3. **Reduced Risk**: Changes affect smaller surface area
4. **Better Transaction Management**: Can properly wrap related operations
5. **Clearer Separation of Concerns**: Each service has single responsibility

### Refactoring Challenges:

1. **Complex Dependencies**: Integrates with 7 other services
2. **Transaction Boundaries**: Need to carefully preserve atomicity
3. **API Compatibility**: Must maintain existing method signatures
4. **Order Creation Logic**: Complex orchestration in createAppointment
5. **Test Storage**: chiefComplaint field used for scheduled appointments

## Recommended Approach

Use the **facade pattern** with specialized services:

1. **UnifiedAppointmentCreationService** - Appointment creation and validation
2. **UnifiedAppointmentSchedulingService** - Slot availability and scheduling
3. **UnifiedAppointmentLifecycleService** - Reschedule, cancel, confirm
4. **UnifiedAppointmentQueryService** - Filtering and retrieval
5. **UnifiedAppointmentCheckInService** - Check-in workflow
6. **UnifiedAppointmentSyncService** - Status synchronization
7. **UnifiedAppointmentPaymentService** - Payment processing
8. **UnifiedAppointmentOrchestratorService** - Facade maintaining original API

This approach:

- Maintains zero breaking changes
- Improves testability and maintainability
- Allows proper transaction management
- Keeps each service under 400 lines
- Preserves all business logic

## Next Steps

1. Create detailed refactoring plan with method distribution
2. Identify all affected API routes and tests
3. Plan transaction boundaries for each service
4. Extract shared utilities
5. Implement specialized services
6. Create orchestrator facade
7. Update imports and barrel exports
8. Verify TypeScript compilation
9. Run integration tests
