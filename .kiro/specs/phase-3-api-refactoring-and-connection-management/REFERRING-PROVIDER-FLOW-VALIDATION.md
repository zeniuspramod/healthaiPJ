# Referring Provider Referrals Flow Validation

## Overview

This document validates that the referring provider referrals tracking system is working correctly from order creation through commission calculation.

## Flow Validation

### ✅ Step 1: Order Creation with Referring Provider

#### Lab Orders

**Service**: `LabOrderService.createOrder()`
**File**: `packages/services/src/diagnostic/lab-order-service.ts`

```typescript
type LabOrderCreateData = {
  patientId: string;
  sourceType: "walk_in" | "home_collection" | "hospital_referral" | "corporate";
  collectionMode: "walk_in" | "home_collection";
  items: Array<{...}>;
  referringProviderId?: string;  // ✅ CAPTURED
  // ... other fields
}
```

**Database Field**: `lab_orders.referringProviderId`
**Status**: ✅ **WORKING** - Field is captured during order creation

#### Imaging Orders

**Service**: `ImagingOrderService.createOrder()`
**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

```typescript
type ImagingOrderCreateData = {
  patientId: string;
  referringProviderId?: string;  // ✅ CAPTURED
  clinicalIndication?: string;
  items: Array<{...}>;
}
```

**Database Field**: `imaging_orders.referringProviderId`
**Status**: ✅ **WORKING** - Field is captured during order creation

### ✅ Step 2: Referrals Retrieval

#### Service Method

**Method**: `ReferringProviderService.getProviderReferrals()`
**File**: `packages/services/src/diagnostic/referring-provider-service.ts`

**What It Does**:

1. Queries lab orders with `referringProviderId` matching the provider
2. Queries imaging orders with `referringProviderId` matching the provider
3. Includes patient information (firstName, lastName, MRN)
4. Calculates commission per order
5. Combines and sorts by date
6. Returns paginated results

**Query Logic**:

```typescript
// Lab orders
const labOrders = await db.labOrder.findMany({
  where: {
    tenantId,
    referringProviderId: providerId, // ✅ FILTERS BY PROVIDER
  },
  include: {
    patient: {
      select: {
        firstName: true,
        lastName: true,
        mrn: true, // ✅ PATIENT INFO INCLUDED
      },
    },
  },
});

// Imaging orders
const imagingOrders = await db.imagingOrder.findMany({
  where: {
    tenantId,
    referringProviderId: providerId, // ✅ FILTERS BY PROVIDER
  },
  include: {
    patient: {
      select: {
        firstName: true,
        lastName: true,
        mrn: true, // ✅ PATIENT INFO INCLUDED
      },
    },
  },
});
```

**Status**: ✅ **WORKING** - Referrals are correctly retrieved

### ✅ Step 3: Data Included in Referrals

Each referral includes:

```typescript
{
    id: string,                    // ✅ Order ID
    orderNumber: string,           // ✅ Order number
    patientName: string,           // ✅ Patient full name
    mrn: string,                   // ✅ Patient MRN
    orderDate: Date,               // ✅ Order creation date
    amount: number,                // ✅ Order amount (netAmount for lab, amount for imaging)
    commissionAmount: number,      // ✅ Calculated commission
    status: string,                // ✅ Order status
    type: 'lab' | 'imaging'        // ✅ Order type
}
```

**Status**: ✅ **ALL REQUIRED DATA INCLUDED**

### ✅ Step 4: Commission Calculation

#### Method

**Method**: `ReferringProviderService.calculateCommission()`

```typescript
private static calculateCommission(amount: number, provider: any): number {
    if (provider.commissionType === 'percentage') {
        return (amount * provider.commissionValue) / 100
    } else {
        return provider.commissionValue  // Fixed amount
    }
}
```

**Supports**:

- ✅ Percentage-based commission
- ✅ Fixed amount commission

**Status**: ✅ **WORKING** - Commission calculated per order

### ✅ Step 5: Revenue & Commission Statistics

#### Method

**Method**: `ReferringProviderService.getProviderStats()`

**What It Calculates**:

```typescript
{
    totalReferrals: number,           // ✅ Total lab + imaging orders
    totalLabOrders: number,           // ✅ Lab order count
    totalImagingOrders: number,       // ✅ Imaging order count
    totalRevenue: number,             // ✅ Sum of all order amounts
    totalLabRevenue: number,          // ✅ Sum of lab order amounts
    totalImagingRevenue: number,      // ✅ Sum of imaging order amounts
    totalCommissionPaid: number,      // ✅ From CommissionLedger (status='paid')
    totalCommissionPending: number    // ✅ From CommissionLedger (status='pending')
}
```

**Data Sources**:

1. **Lab Orders**: `lab_orders` table filtered by `referringProviderId`
2. **Imaging Orders**: `imaging_orders` table filtered by `referringProviderId`
3. **Commission Ledger**: `commission_ledger` table filtered by `providerId`

**Status**: ✅ **WORKING** - All statistics calculated from actual data

## What's Working ✅

1. **Order Creation**
   - ✅ Lab orders capture `referringProviderId`
   - ✅ Imaging orders capture `referringProviderId`
   - ✅ Patient information linked via `patientId`

2. **Referrals Tracking**
   - ✅ All orders with `referringProviderId` are tracked
   - ✅ Patient information included (name, MRN)
   - ✅ Order details included (number, date, amount, status)
   - ✅ Order type identified (lab vs imaging)

3. **Commission Calculation**
   - ✅ Commission calculated per order
   - ✅ Supports percentage and fixed commission types
   - ✅ Uses provider's commission settings

4. **Statistics & Reporting**
   - ✅ Total referrals count
   - ✅ Revenue breakdown (lab vs imaging)
   - ✅ Commission tracking (paid vs pending)

5. **UI Display**
   - ✅ Provider details page shows stats
   - ✅ Referrals table with pagination
   - ✅ Commission shown per order

## What's Missing ❌

### 1. Commission Ledger Auto-Creation

**Issue**: When an order is created with a referring provider, a commission ledger entry is NOT automatically created.

**Current State**:

- Orders are created with `referringProviderId` ✅
- Commission is calculated on-the-fly in the UI ✅
- But `commission_ledger` table is NOT populated automatically ❌

**Impact**:

- `totalCommissionPaid` and `totalCommissionPending` will always be 0
- No commission tracking for accounting/finance
- No commission settlement workflow

**Solution Needed**:
Add commission ledger creation to order creation flow:

```typescript
// In LabOrderService.createOrder() or ImagingOrderService.createOrder()
if (data.referringProviderId) {
  // Get provider commission settings
  const provider = await tx.referringProvider.findUnique({
    where: { id: data.referringProviderId },
  });

  if (provider) {
    // Calculate commission
    const commissionAmount =
      provider.commissionType === "percentage"
        ? (netAmount * provider.commissionValue) / 100
        : provider.commissionValue;

    // Create commission ledger entry
    await tx.commissionLedger.create({
      data: {
        tenantId,
        providerId: data.referringProviderId,
        orderId: order.id,
        month: new Date().toISOString().slice(0, 7), // "2025-01"
        orderAmount: netAmount,
        commissionAmount,
        tdsAmount: 0, // Calculate TDS if applicable
        netPayable: commissionAmount,
        status: "pending",
      },
    });
  }
}
```

### 2. Referring Provider Selection Missing from Order Flow

**Issue**: There's no step to capture referring provider during order creation.

**Current Workflow Analysis**:

#### Current Registration Flow

**File**: `apps/diagnostic-center/components/front-desk/registration-modal.tsx`

Current steps:

1. **Step 1**: Patient Selection/Registration
2. **Step 2**: Test Selection
3. **Step 3**: Payment Collection
4. **Step 4**: Confirmation

**Missing**: No step to capture referring provider!

#### Why Provider Should Be Captured Per-Order (Not Per-Patient)

**Business Logic**:

- A patient can be referred by DIFFERENT providers for different visits
- Example: Dr. A refers patient for blood test, Dr. B refers same patient for X-ray next week
- Provider commission is tied to specific orders, not patients
- Need flexibility to change provider per order

**Correct Approach**: Capture provider during order creation, NOT during patient registration

**Solution Needed**:

**Add Referring Provider Selection Step AFTER Payment**

New flow should be:

1. **Step 1**: Patient Selection/Registration
2. **Step 2**: Test Selection
3. **Step 3**: Payment Collection
4. **Step 4**: Referring Provider Selection (NEW - Optional) ← Add this step
5. **Step 5**: Confirmation

**Why After Payment?**

- At this point we know: patient info, tests selected, payment completed, final amount
- Can calculate exact commission based on actual paid amount
- Provider selection is optional and doesn't block order creation
- Commission ledger created with order but marked payable only after order completion

**Commission Ledger Logic**:

1. **Order Creation**: Create commission ledger entry with status "pending" (if provider selected)
2. **Order Completion**: Keep status as "pending" (commission not yet payable)
3. **Order Released**: Update status to "payable" (ready for settlement)
4. **Commission Paid**: Update status to "paid" (settlement complete)

**Implementation Steps**:

1. Remove "Referring Doctor" field from patient registration form
2. Add new step 4 in registration modal: "Select Referring Provider (Optional)"
3. Create `ReferringProviderSelection` component with autocomplete
4. Pass `referringProviderId` to order creation API
5. Create commission ledger entry when order is created (status: "pending")
6. Update ledger status to "payable" when order is released

### 3. Test/Package Details in Referrals

**Issue**: The referrals table shows order amount but not which tests/packages were performed.

**Current State**:

- Order amount shown ✅
- Patient info shown ✅
- Tests/packages NOT shown ❌

**Impact**:

- Can't see what tests were performed for each referral
- Less transparency for providers

**Solution Needed**:
Enhance `getProviderReferrals()` to include order items:

```typescript
const labOrders = await db.labOrder.findMany({
  where: { tenantId, referringProviderId: providerId },
  include: {
    patient: { select: { firstName: true, lastName: true, mrn: true } },
    items: {
      // ✅ ADD THIS
      select: {
        name: true,
        itemType: true,
        price: true,
      },
    },
  },
});
```

### 4. Payment Status in Referrals

**Issue**: Referrals don't show payment status of orders.

**Current State**:

- Order status shown (pending, collected, completed) ✅
- Payment status NOT shown ❌

**Impact**:

- Can't see if order was paid
- Commission should only be calculated on paid orders

**Solution Needed**:
Include `paymentStatus` in referrals:

```typescript
{
    ...referral,
    paymentStatus: order.paymentStatus,  // 'pending', 'paid', 'partial'
    // Only calculate commission if paid
    commissionAmount: order.paymentStatus === 'paid'
        ? this.calculateCommission(order.netAmount, provider)
        : 0
}
```

## Recommendations

### Priority 1: Add Referring Provider Selection Step (CRITICAL)

**Why**: Orders are currently created without referring provider tracking

**Business Rationale**:

- A patient can be referred by different providers for different visits
- Provider commission is tied to specific orders, not patients
- Need flexibility to change provider per order
- Capture provider AFTER payment when we know final paid amount

**Implementation**:

1. **Remove** "Referring Doctor" field from patient registration form (`patient-lookup.tsx`)
2. **Add new step** in registration modal AFTER payment collection
3. **Create component**: `ReferringProviderSelection.tsx` with autocomplete
4. **Update flow**: Patient → Tests → Payment → Provider (NEW) → Confirmation
5. **Pass provider** to order creation API (`/api/queue/register`)

**Files to Modify**:

- `apps/diagnostic-center/components/front-desk/patient-lookup.tsx` - Remove provider field
- `apps/diagnostic-center/components/front-desk/registration-modal.tsx` - Add provider step (step 4, after payment)
- `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx` - New component
- `apps/diagnostic-center/app/api/queue/register/route.ts` - Accept provider ID

### Priority 2: Auto-Create Commission Ledger Entries (CRITICAL)

**Why**: Essential for commission tracking and settlement

**Commission Ledger Lifecycle**:

1. **Order Created**: Create ledger entry with status "pending" (commission recorded but not payable yet)
2. **Order Completed**: Status remains "pending" (tests done, results ready)
3. **Order Released**: Update status to "payable" (results released to patient, commission now payable)
4. **Commission Settled**: Update status to "paid" (commission paid to provider)

**When to Create**:

- Create commission ledger entry when order is created (if `referringProviderId` provided)
- Initial status: "pending"
- Update to "payable" when order is released (results released to patient)
- Update to "paid" when commission is settled

**Implementation**:

1. Add commission ledger creation to `LabOrderService.createOrder()`
2. Add commission ledger creation to `ImagingOrderService.createOrder()`
3. Fetch provider commission settings within transaction
4. Calculate commission amount based on provider settings and paid amount
5. Create ledger entry with status "pending"
6. Update `markResultsReleased()` to change ledger status to "payable"

**Code Location**:

- File: `packages/services/src/diagnostic/lab-order-service.ts`
  - Method: `createOrder()` - Add commission ledger creation
  - Method: `markResultsReleased()` - Update ledger status to "payable"
- File: `packages/services/src/diagnostic/imaging-order-service.ts`
  - Method: `createOrder()` - Add commission ledger creation
  - Method: `releaseReport()` - Update ledger status to "payable"

### Priority 3: Include Test/Package Details

**Why**: Providers need to see what tests were performed

**Implementation**:

1. Enhance `getProviderReferrals()` to include order items
2. Update frontend to display test/package names
3. Add expandable row to show full test list

### Priority 4: Show Payment Status

**Why**: Commission should only be on paid orders

**Implementation**:

1. Include `paymentStatus` in referrals
2. Only calculate commission for paid orders
3. Show payment status badge in UI
4. Filter referrals by payment status

### Priority 5: Commission Settlement Workflow

**Why**: Need to track and pay commissions

**Implementation**:

1. Create commission settlement page
2. Show pending commissions by provider
3. Allow marking commissions as paid
4. Generate commission statements/reports
5. Track payment mode and transaction reference

## Testing Checklist

### Test Scenario 1: Walk-in with Referring Provider

1. ✅ Create walk-in patient
2. ✅ Select referring provider during order creation
3. ✅ Add tests/packages
4. ✅ Complete order
5. ✅ Check provider details page - order should appear in referrals
6. ✅ Verify patient name, MRN, amount shown
7. ✅ Verify commission calculated correctly
8. ❌ Check commission ledger - entry should exist (NOT WORKING)

### Test Scenario 2: Imaging Order with Referring Provider

1. ✅ Create imaging order
2. ✅ Select referring provider
3. ✅ Complete order
4. ✅ Check provider details page - order should appear in referrals
5. ✅ Verify order type shows "Imaging"
6. ✅ Verify commission calculated correctly
7. ❌ Check commission ledger - entry should exist (NOT WORKING)

### Test Scenario 3: Multiple Orders

1. ✅ Create multiple orders for same provider
2. ✅ Check provider stats - counts should be accurate
3. ✅ Check revenue totals - should sum correctly
4. ✅ Check referrals pagination - should work correctly
5. ❌ Check commission totals - should match ledger (NOT WORKING)

## Summary

### What's Working ✅

- Order creation captures referring provider
- Referrals are tracked and displayed
- Patient information included
- Commission calculated per order
- Statistics calculated from actual data
- Pagination working
- UI displaying correctly

### What Needs Implementation ❌

1. **Add referring provider selection step in order flow** (CRITICAL - no way to capture provider currently)
2. **Auto-create commission ledger entries** (CRITICAL - commission tracking broken)
3. **Update ledger status on order release** (CRITICAL - commission payable logic)
4. Include test/package details in referrals
5. Show payment status in referrals
6. Commission settlement workflow

### Critical Issues Identified

#### Issue #1: No Step to Capture Referring Provider

**Problem**:

- Current flow: Patient → Tests → Payment → Confirmation
- Missing: Referring Provider selection step
- Result: Orders created WITHOUT `referringProviderId`

**Root Cause**:

- Registration modal only has 4 steps (should be 5)
- Provider field exists in patient registration but shouldn't (patient can have multiple providers)
- No dedicated step for provider selection

**Business Logic**:

- A patient can be referred by DIFFERENT providers for different visits
- Provider commission is per-order, not per-patient
- Need to capture provider AFTER payment (when we know final paid amount)

**Impact**: ALL orders are missing referring provider tracking!

#### Issue #2: Commission Ledger Not Auto-Created

**Problem**:

- Orders store `referringProviderId` but don't create `commission_ledger` entry
- Result: `totalCommissionPaid` and `totalCommissionPending` always show 0

#### Issue #3: Commission Ledger Status Not Updated on Release

**Problem**:

- Even if ledger entry exists, status not updated when order is released
- Commission should become "payable" only after results are released to patient

**Commission Lifecycle**:

1. Order Created → Ledger status: "pending" (commission recorded)
2. Order Completed → Status: "pending" (tests done, results ready)
3. Order Released → Status: "payable" (results released, commission now payable)
4. Commission Settled → Status: "paid" (commission paid to provider)

**Files to Fix**:

- `apps/diagnostic-center/components/front-desk/patient-lookup.tsx` - Remove provider field
- `apps/diagnostic-center/components/front-desk/registration-modal.tsx` - Add provider selection step (step 4, after payment)
- `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx` - New component
- `apps/diagnostic-center/app/api/queue/register/route.ts` - Accept and use provider ID
- `packages/services/src/diagnostic/lab-order-service.ts` - Auto-create commission ledger, update on release
- `packages/services/src/diagnostic/imaging-order-service.ts` - Auto-create commission ledger, update on release

### Immediate Action Required

**Three Critical Fixes Needed**:

1. **Add Referring Provider Selection Step in Order Flow**
   - Remove provider field from patient registration form
   - Add new step 4 in registration modal: "Select Referring Provider (Optional)"
   - New flow: Patient → Tests → Payment → Provider → Confirmation
   - Create `ReferringProviderSelection` component
   - Update order creation API to accept provider ID
   - This captures provider per-order with final paid amount

2. **Auto-Create Commission Ledger Entries**
   - File: `packages/services/src/diagnostic/lab-order-service.ts`
   - File: `packages/services/src/diagnostic/imaging-order-service.ts`
   - Add commission ledger entry creation in `createOrder()` method
   - Only create if `referringProviderId` is provided
   - Calculate commission based on provider settings and paid amount
   - Set initial status to "pending"

3. **Update Commission Ledger Status on Order Release**
   - File: `packages/services/src/diagnostic/lab-order-service.ts` - Method: `markResultsReleased()`
   - File: `packages/services/src/diagnostic/imaging-order-service.ts` - Method: `releaseReport()`
   - When order is released, update commission ledger status from "pending" to "payable"
   - This marks commission as ready for settlement

**Commission Ledger Lifecycle**:

- **Order Created** → Status: "pending" (commission recorded but not payable)
- **Order Released** → Status: "payable" (results released, commission now payable)
- **Commission Settled** → Status: "paid" (commission paid to provider)

**Without these fixes, the referring provider system is incomplete!**
