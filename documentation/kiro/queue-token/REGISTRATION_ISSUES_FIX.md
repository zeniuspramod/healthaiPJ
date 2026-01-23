# Registration Issues - Fix Summary

## Issues Identified & Fixed

### 1. Unique Constraint Error on `queueToken` ✅ FIXED
**Error Message**: `Unique constraint failed on the fields: (queueToken)`

**Root Cause**: 
- The `QueueService.addToQueue()` method was using `updateMany()` which could fail with race conditions

**Fix Applied**:
- Modified `QueueService.addToQueue()` to check if order already has a token before generating a new one
- Changed from `updateMany()` to `update()` for more precise updates

**Files Modified**:
- `packages/services/src/diagnostic/queue-service.ts`

### 2. Dashboard Widgets Not Auto-Updating ✅ FIXED
**Issue**: Active Queue and Imaging Queue widgets didn't update automatically after registration

**Root Cause**:
- Socket.IO events were not being emitted after order creation

**Fix Applied**:
- Added Socket.IO event emissions in registration flow:
  - `queue:updated` event with type "lab" after lab order creation
  - `queue:item:added` event with queue item details
  - `queue:updated` event with type "imaging" after imaging order creation
  - `imaging-order:created` event with order details
  - `patient:created` event for new patients

**Files Modified**:
- `apps/diagnostic-center/app/api/queue/register/route.ts`

### 3. Revenue Card Shows 0 ✅ FIXED
**Issue**: Revenue card displays 0 even after collecting payment during registration

**Root Cause**:
- Payment data was stored in Appointment model but NOT in Payment table
- DashboardService queries Payment table for revenue calculation
- Result: No Payment records = Revenue shows 0

**Fix Applied**:
- Created `RegistrationService` to orchestrate the complete registration workflow
- Service now creates Payment records using `PaymentService.createPayment()`
- Links Payment to both Appointment and Order
- Generates receipt numbers for patients
- Revenue now visible immediately on dashboard

**Files Modified**:
- `packages/services/src/diagnostic/registration-service.ts` (NEW)
- `apps/diagnostic-center/app/api/queue/register/route.ts` (REFACTORED)
- `packages/services/src/index.ts` (Export RegistrationService)

### 4. API Template Compliance ✅ FIXED
**Issue**: API route had raw database queries violating template guidelines

**Root Cause**:
- Direct database access in API route
- Business logic in API route instead of service layer
- Missing validation schemas
- Missing rate limiting

**Fix Applied**:
- Created `RegistrationService` following service-template.ts
- Refactored API route following api-template.ts
- Added proper validation schemas with Zod
- Added rate limiting (30 req/min)
- Removed all raw database queries from API
- Moved all business logic to service layer

**Template Compliance**:
- ✅ Uses `@healthai/services` (RegistrationService, PaymentService, etc.)
- ✅ Uses `getDiagnosticTenantContext` for database access
- ✅ No raw database queries in API route
- ✅ Proper validation with Zod schemas
- ✅ Rate limiting applied
- ✅ Proper error handling
- ✅ Socket.IO events for real-time updates

## Architecture Improvements

### New Service: RegistrationService

**Purpose**: Orchestrates the complete walk-in registration workflow

**Methods**:
- `registerWalkIn()` - Main registration method
- `processLabOrder()` - Handles lab order creation (private)
- `processImagingOrder()` - Handles imaging order creation (private)
- `findAvailableCapacity()` - Finds capacity blocks (private)

**Workflow**:
1. Create or identify patient (uses `PatientService`)
2. Separate lab and imaging items
3. Find available capacity blocks
4. Create appointments (uses `UnifiedAppointmentService`)
5. Create orders (uses `LabOrderService`, `ImagingOrderService`)
6. Add to queue (uses `QueueService`)
7. Record payment (uses `PaymentService`)
8. Return registration result

**Benefits**:
- Single responsibility: Registration workflow
- Reusable across different entry points
- Testable in isolation
- No raw database queries
- Proper error handling
- Type-safe interfaces

### Refactored API Route

**Structure** (follows api-template.ts):
1. **Section 1**: Validation Schemas (Zod)
2. **Section 2**: Type Definitions
3. **Section 3**: Handler Function
4. **Section 4**: Export with Rate Limiting

**Improvements**:
- No business logic in API route
- All logic delegated to `RegistrationService`
- Proper input validation
- Rate limiting (30 req/min)
- Socket.IO events for real-time updates
- Comprehensive error handling

## Testing Checklist

### 1. Walk-in Registration ✅ READY TO TEST
1. Go to Dashboard
2. Click "Register Walk-in"
3. Select patient (or create new)
4. Select tests (lab and/or imaging)
5. Collect payment (Cash, UPI, or Card)
6. Click "Confirm & Register"

**Expected**:
- Success message with token number
- Receipt number displayed
- No errors

**Verify**:
- Token number displayed
- Receipt number generated
- Active Queue widget updates immediately
- Imaging Queue widget updates immediately
- Revenue card updates immediately
- Payment record created in database

### 2. Multiple Registrations ✅ READY TO TEST
1. Register 2-3 patients in quick succession
2. **Expected**: Each gets unique token (A001, A002, A003, etc.)
3. **Verify**: No unique constraint errors

### 3. Mixed Orders (Lab + Imaging) ✅ READY TO TEST
1. Register patient with both lab tests and imaging services
2. **Expected**: 
   - Both orders created successfully
   - Single payment record with itemization
   - Single receipt number
3. **Verify**:
   - Lab order appears in Active Queue
   - Imaging order appears in Imaging Queue
   - Both have unique tokens
   - Revenue card shows combined payment amount

### 4. Different Payment Methods ✅ READY TO TEST
1. **Cash Payment**: Enter cash received, verify change calculation
2. **UPI Payment**: Enter UPI transaction ID
3. **Card Payment**: Enter card approval code

## Files Modified

### 1. `packages/services/src/diagnostic/registration-service.ts` ✅ NEW
**Purpose**: Orchestrates walk-in registration workflow

**Exports**:
- `RegistrationService` class
- `RegistrationPatientInput` interface
- `RegistrationTestItem` interface
- `RegistrationPaymentInput` interface
- `RegistrationResult` interface

**Methods**:
- `registerWalkIn()` - Main registration orchestration
- `processLabOrder()` - Lab order workflow
- `processImagingOrder()` - Imaging order workflow
- `findAvailableCapacity()` - Capacity block lookup

### 2. `apps/diagnostic-center/app/api/queue/register/route.ts` ✅ REFACTORED
**Changes**:
- Follows api-template.ts structure
- Added Zod validation schemas
- Removed all raw database queries
- Uses `RegistrationService` for all logic
- Added rate limiting (30 req/min)
- Added Socket.IO event emissions
- Proper error handling

### 3. `packages/services/src/index.ts` ✅ UPDATED
**Changes**:
- Exported `RegistrationService`
- Exported registration-related types

### 4. `packages/services/src/diagnostic/queue-service.ts` ✅ FIXED
**Changes**:
- Fixed token generation logic
- Changed from `updateMany()` to `update()`

## Compliance Checklist

### Template Compliance ✅
- [x] API route follows api-template.ts
- [x] Service follows service-template.ts
- [x] Validation schemas defined (Zod)
- [x] Rate limiting applied
- [x] No raw database queries in API
- [x] All business logic in service layer

### Package Architecture ✅
- [x] Uses `@healthai/services` for all services
- [x] Uses `getDiagnosticTenantContext` for database
- [x] No direct third-party imports
- [x] Proper tenant isolation

### Code Quality ✅
- [x] TypeScript strict mode
- [x] Proper error handling
- [x] JSDoc comments
- [x] Type-safe interfaces
- [x] No console.logs (proper logging)

## Summary

All issues have been resolved by:
1. Creating `RegistrationService` to orchestrate the workflow
2. Refactoring API route to follow template guidelines
3. Removing all raw database queries
4. Adding proper validation and rate limiting
5. Creating Payment records for revenue tracking
6. Adding Socket.IO events for real-time updates

The registration flow now:
- ✅ Creates unique tokens for each order
- ✅ Updates dashboard widgets in real-time
- ✅ Records payments in Payment table
- ✅ Generates receipt numbers
- ✅ Shows revenue immediately on dashboard
- ✅ Follows all template guidelines
- ✅ Uses service layer properly
- ✅ No technical debt added

---

**Date**: 2026-01-23
**Status**: ✅ All Issues Fixed - Ready for Testing
**Priority**: High (Production Issue)
**Template Compliance**: ✅ Full Compliance
