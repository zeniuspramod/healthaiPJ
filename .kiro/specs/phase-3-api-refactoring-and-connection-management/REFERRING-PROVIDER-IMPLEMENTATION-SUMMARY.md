# Referring Provider Selection Flow - Implementation Summary

## Overview

Implemented the referring provider selection flow as step 4 in the patient registration process (after payment). This allows capturing the referring provider per-order with automatic commission ledger creation.

## Changes Made

### 1. Schema Updates

**File**: `packages/database/prisma/diagnostic/schema.prisma`

- **Updated CommissionLedger model**:
  - Added "payable" status to the status field
  - Status values: "pending", "payable", "paid"
  - "pending": Commission recorded but order not yet released
  - "payable": Order released, commission now payable to provider
  - "paid": Commission paid to provider

**Action Required**: Run `npx prisma generate --schema=packages/database/prisma/diagnostic/schema.prisma` to regenerate Prisma client

### 2. Component Changes

#### A. Patient Lookup Component

**File**: `apps/diagnostic-center/components/front-desk/patient-lookup.tsx`

**Changes**:

- Removed "Referring Doctor (Optional)" field from patient registration form
- Removed `referringProvider` state variable
- Removed `ReferringDoctorAutocomplete` component usage
- Removed import for `ReferringDoctorAutocomplete`

**Rationale**: Provider selection moved to step 4 (after payment) since a patient can be referred by different providers for different visits.

#### B. New Provider Selection Component

**File**: `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx` (NEW)

**Features**:

- Provider autocomplete with search functionality
- Fetches full provider details including commission settings
- Calculates commission based on provider settings:
  - Percentage-based: `(paidAmount * commissionValue) / 100`
  - Fixed amount: `commissionValue`
- Calculates TDS (10% of commission)
- Calculates net payable (commission - TDS)
- Displays commission breakdown in a card
- Optional selection (can skip if no referring provider)

**Props**:

- `paidAmount`: Total amount paid (after discounts)
- `onProviderSelect`: Callback when provider selected
- `selectedProvider`: Currently selected provider

#### C. Registration Modal

**File**: `apps/diagnostic-center/components/front-desk/registration-modal.tsx`

**Changes**:

- Added step 4 for referring provider selection
- Updated step indicators from 3 to 4 steps
- Added `referringProvider` state variable
- Updated step titles:
  - Step 1: Identify Patient
  - Step 2: Select Tests
  - Step 3: Collect Payment
  - Step 4: Referring Doctor (NEW)
  - Step 5: Registration Complete
- Pass `referringProviderId` to API in request body
- Reset `referringProvider` in reset function

### 3. API Changes

**File**: `apps/diagnostic-center/app/api/queue/register/route.ts`

**Changes**:

- Added `referringProviderId` to `RegisterWalkInSchema` validation (optional)
- Extract `referringProviderId` from validated request data
- Pass `referringProviderId` to `LabOrderService.createOrder()`
- Pass `referringProviderId` to `ImagingOrderService.createOrder()`
- Applied to both scheduled appointment check-in and walk-in registration flows

### 4. Service Layer Changes (PENDING)

The following service layer changes are **NOT YET IMPLEMENTED** but are documented here for the next phase:

#### A. Lab Order Service

**File**: `packages/services/src/diagnostic/lab-order-service.ts`

**Required Changes**:

1. **In `createOrder()` method** - Auto-create commission ledger:

   ```typescript
   // After order creation, within the same transaction:
   if (data.referringProviderId) {
     // Fetch provider commission settings
     const provider = await tx.referringProvider.findUnique({
       where: { id: data.referringProviderId },
       select: {
         commissionType: true,
         commissionValue: true,
       },
     });

     if (provider) {
       // Calculate commission on netAmount (paid amount after GST)
       let commissionAmount = 0;
       if (provider.commissionType === "percentage") {
         commissionAmount = (netAmount * provider.commissionValue) / 100;
       } else {
         commissionAmount = provider.commissionValue;
       }

       // Calculate TDS (10%)
       const tdsAmount = commissionAmount * 0.1;

       // Calculate net payable
       const netPayable = commissionAmount - tdsAmount;

       // Get month for ledger
       const month = new Date().toISOString().slice(0, 7); // "2025-01"

       // Create commission ledger entry with status "pending"
       await tx.commissionLedger.create({
         data: {
           tenantId,
           providerId: data.referringProviderId,
           orderId: order.id,
           month,
           orderAmount: netAmount,
           commissionAmount,
           tdsAmount,
           netPayable,
           status: "pending", // Order created but not released yet
         },
       });
     }
   }
   ```

2. **In `markResultsReleased()` method** - Update commission ledger status:

   ```typescript
   // After updating order with resultsReleasedAt timestamp:

   // Update commission ledger status from "pending" to "payable"
   await tx.commissionLedger.updateMany({
     where: {
       tenantId,
       orderId,
       status: "pending",
     },
     data: {
       status: "payable", // Results released, commission now payable
     },
   });
   ```

#### B. Imaging Order Service

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

**Required Changes**:

1. **In `createOrder()` method** - Auto-create commission ledger:

   ```typescript
   // After order creation, within the same transaction:
   if (data.referringProviderId) {
     // Fetch provider commission settings
     const provider = await tx.referringProvider.findUnique({
       where: { id: data.referringProviderId },
       select: {
         commissionType: true,
         commissionValue: true,
       },
     });

     if (provider) {
       // Calculate commission on totalAmount (imaging doesn't have GST breakdown)
       let commissionAmount = 0;
       if (provider.commissionType === "percentage") {
         commissionAmount = (totalAmount * provider.commissionValue) / 100;
       } else {
         commissionAmount = provider.commissionValue;
       }

       // Calculate TDS (10%)
       const tdsAmount = commissionAmount * 0.1;

       // Calculate net payable
       const netPayable = commissionAmount - tdsAmount;

       // Get month for ledger
       const month = new Date().toISOString().slice(0, 7); // "2025-01"

       // Create commission ledger entry with status "pending"
       await tx.commissionLedger.create({
         data: {
           tenantId,
           providerId: data.referringProviderId,
           orderId: order.id,
           month,
           orderAmount: totalAmount,
           commissionAmount,
           tdsAmount,
           netPayable,
           status: "pending", // Order created but not released yet
         },
       });
     }
   }
   ```

2. **In `releaseReport()` method** - Update commission ledger status:

   ```typescript
   // After updating order status to "released":

   // Update commission ledger status from "pending" to "payable"
   await tx.commissionLedger.updateMany({
     where: {
       tenantId,
       orderId,
       status: "pending",
     },
     data: {
       status: "payable", // Report released, commission now payable
     },
   });
   ```

#### C. Referring Provider Service

**File**: `packages/services/src/diagnostic/referring-provider-service.ts`

**Required Changes**:

1. **In `getProviderStats()` method** - Update to use new "payable" status:

   ```typescript
   // Update commission queries to separate pending and payable

   // Total pending commissions (orders created but not released)
   const pendingCommissions = await db.commissionLedger.aggregate({
     where: {
       tenantId,
       providerId,
       status: "pending",
     },
     _sum: {
       netPayable: true,
     },
   });

   // Total payable commissions (orders released, ready to pay)
   const payableCommissions = await db.commissionLedger.aggregate({
     where: {
       tenantId,
       providerId,
       status: "payable",
     },
     _sum: {
       netPayable: true,
     },
   });

   // Total paid commissions
   const paidCommissions = await db.commissionLedger.aggregate({
     where: {
       tenantId,
       providerId,
       status: "paid",
     },
     _sum: {
       netPayable: true,
     },
   });

   return {
     ...otherStats,
     totalCommissionPending: pendingCommissions._sum.netPayable || 0,
     totalCommissionPayable: payableCommissions._sum.netPayable || 0,
     totalCommissionPaid: paidCommissions._sum.netPayable || 0,
   };
   ```

## Commission Ledger Lifecycle

1. **Order Created** → Status: "pending"
   - Commission recorded when order is created
   - Commission amount calculated based on provider settings
   - TDS calculated (10% of commission)
   - Net payable calculated (commission - TDS)
   - Status set to "pending" (not yet payable)

2. **Order Released** → Status: "payable"
   - When lab results are released (`markResultsReleased()`)
   - When imaging report is released (`releaseReport()`)
   - Status updated from "pending" to "payable"
   - Commission now ready to be paid to provider

3. **Commission Settled** → Status: "paid"
   - When commission is paid to provider
   - Status updated from "payable" to "paid"
   - Payment details recorded (paymentMode, transactionRef, paidAt)

## Testing Instructions

### 1. Schema Update

```bash
# Regenerate Prisma client with updated schema
npx prisma generate --schema=packages/database/prisma/diagnostic/schema.prisma
```

### 2. Test Patient Registration Flow

1. **Start Registration**:
   - Click "Register Walk-In" button
   - Search for existing patient or create new patient
   - Click "Next"

2. **Select Tests**:
   - Select one or more lab tests or imaging services
   - Verify total amount is calculated correctly
   - Click "Next"

3. **Collect Payment**:
   - Enter payment details (Cash/UPI/Card)
   - Click "Next"

4. **Select Referring Provider** (NEW STEP):
   - Search for referring doctor by name
   - Select from existing providers or add new
   - Verify commission calculation is displayed:
     - Commission amount (based on provider settings)
     - TDS amount (10% of commission)
     - Net payable (commission - TDS)
   - Can skip this step if no referring provider
   - Click "Confirm & Register"

5. **Verify Registration**:
   - Check queue token is generated
   - Verify order is created with referring provider ID
   - Check commission ledger entry is created (status: "pending")

### 3. Test Commission Ledger Creation (After Service Layer Implementation)

1. **Create Order with Referring Provider**:
   - Complete registration with referring provider selected
   - Verify commission ledger entry is created in database:
     ```sql
     SELECT * FROM commission_ledger
     WHERE orderId = '<order_id>'
     AND status = 'pending';
     ```

2. **Release Results**:
   - Mark lab results as released OR release imaging report
   - Verify commission ledger status updated to "payable":
     ```sql
     SELECT * FROM commission_ledger
     WHERE orderId = '<order_id>'
     AND status = 'payable';
     ```

3. **Verify Provider Stats**:
   - Check provider dashboard shows correct commission amounts
   - Verify pending vs payable commissions are separated

## Next Steps

1. **Run Prisma Generate**: Update Prisma client with new schema
2. **Implement Service Layer Changes**: Add commission ledger auto-creation logic
3. **Test End-to-End Flow**: Verify commission lifecycle works correctly
4. **Update Provider Dashboard**: Show pending vs payable commissions separately

## Files Modified

1. `packages/database/prisma/diagnostic/schema.prisma` - Added "payable" status
2. `apps/diagnostic-center/components/front-desk/patient-lookup.tsx` - Removed provider field
3. `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx` - NEW component
4. `apps/diagnostic-center/components/front-desk/registration-modal.tsx` - Added step 4
5. `apps/diagnostic-center/app/api/queue/register/route.ts` - Accept provider ID

## Files Pending Changes

~~All service layer changes have been implemented!~~

## ✅ Service Layer Implementation Complete

All pending service layer changes have been successfully implemented:

### 1. Lab Order Service ✅

**File**: `packages/services/src/diagnostic/lab-order-service.ts`

**Implemented Changes**:

- ✅ Auto-create commission ledger in `createOrder()` method
- ✅ Update commission ledger status in `markResultsReleased()` method

### 2. Imaging Order Service ✅

**File**: `packages/services/src/diagnostic/imaging-order-service.ts`

**Implemented Changes**:

- ✅ Auto-create commission ledger in `createOrder()` method
- ✅ Update commission ledger status in `releaseReport()` method

### 3. Referring Provider Service ✅

**File**: `packages/services/src/diagnostic/referring-provider-service.ts`

**Implemented Changes**:

- ✅ Updated `getProviderStats()` to separate pending, payable, and paid commissions
- ✅ Changed to use `netPayable` field instead of `commissionAmount`
- ✅ Returns three separate totals:
  - `totalCommissionPending`: Orders created but not released
  - `totalCommissionPayable`: Orders released, ready to pay
  - `totalCommissionPaid`: Commissions already paid

## Notes

- Provider selection is **optional** - users can skip if no referring provider
- Commission is calculated on **paid amount** (after discounts)
- TDS is **10%** of commission amount
- Commission ledger is created with status **"pending"** when order is created
- Status changes to **"payable"** when results/report are released
- Status changes to **"paid"** when commission is settled with provider
