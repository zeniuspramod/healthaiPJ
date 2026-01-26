# Referring Provider Autocomplete Fix

## Issue 1: toFixed() Error (FIXED ✅)

**Error**: "Cannot read properties of undefined (reading 'toFixed')"

**Location**: Referring provider selection component during provider selection

**Root Cause**: Two issues were identified:

1. **Missing null checks**: The `calculateCommission` function didn't check if `commissionValue` was null/undefined before performing calculations
2. **API response structure mismatch**: The API returns `{ provider, stats }` but the component was expecting just the provider object directly

### Fix Applied

#### 1. Added Null Checks in Commission Calculation

**File**: `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx`

**Change**: Added validation to check if commission settings exist before calculating:

```typescript
const calculateCommission = (provider: ReferringProvider) => {
  // Check if provider has commission settings configured
  if (
    !provider.commissionType ||
    provider.commissionValue == null ||
    provider.commissionValue === undefined
  ) {
    setCommission(null);
    return;
  }

  // ... rest of calculation logic
};
```

#### 2. Fixed API Response Handling

**File**: `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx`

**Change**: Extract provider from API response correctly:

```typescript
const data = await res.json();
// API returns { provider, stats } - extract provider
const providerData = data.provider || data;

setProvider(providerData);
onProviderSelect(providerData);
```

#### 3. Added Warning Message for Missing Commission Settings

**File**: `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx`

**Change**: Display a warning when provider doesn't have commission settings:

```tsx
{
  /* Warning: No Commission Settings */
}
{
  provider && !commission && !isLoadingCommission && (
    <Card className="p-4 bg-yellow-50 border-yellow-200">
      <div className="flex items-start gap-2">
        <Info className="h-5 w-5 text-yellow-600 mt-0.5" />
        <div>
          <h3 className="font-semibold text-yellow-900">
            No Commission Settings
          </h3>
          <p className="text-sm text-yellow-700">
            This provider does not have commission settings configured. No
            commission will be recorded for this order.
          </p>
        </div>
      </div>
    </Card>
  );
}
```

## Issue 2: referringProviderId Not Saved to Database (FIXED ✅)

**Problem**: The `referringProviderId` field in the `lab_orders` table was NULL even after selecting a provider

**Database Evidence**:

```
referringProviderId column was empty (NULL) in lab_orders table
```

### Root Cause Found

The issue was in the `UnifiedAppointmentService.createAppointment` method. When creating walk-in registrations, the API passes `referringProviderId` to this service, which then creates the lab order internally. However, the service was **NOT passing the `referringProviderId`** to `LabOrderService.createOrder`.

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Problem Location**: Line 278 - The call to `LabOrderService.createOrder` was missing `referringProviderId`

### Fix Applied

#### 1. Added referringProviderId to Method Signature

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Change**: Added `referringProviderId` to the input type (line 34):

```typescript
static async createAppointment(
  tenantId: string,
  data: {
    // ... other fields
    referringProviderId?: string; // Referring provider ID
    // ... other fields
  },
) {
```

#### 2. Pass referringProviderId to LabOrderService

**File**: `packages/services/src/diagnostic/unified-appointment-service.ts`

**Change**: Added `referringProviderId` to the LabOrderService.createOrder call (line 285):

```typescript
await LabOrderService.createOrder(tenantId, {
  patientId: data.patientId,
  sourceType: sourceType,
  collectionMode:
    data.bookingType === "home_collection" ? "home_collection" : "walk_in",
  referringProviderId: data.referringProviderId, // Pass referring provider ID
  items: [...testItems, ...packageItems].map((test) => {
    // ... mapping logic
  }),
  // ... other fields
});
```

### Data Flow Verification

The complete data flow is now:

1. **Frontend** (`registration-modal.tsx`):
   - User selects provider → `setReferringProvider(providerData)`
   - On submit → `referringProviderId: referringProvider?.id` ✅

2. **API** (`/api/queue/register`):
   - Receives `referringProviderId` in request body ✅
   - Passes to `UnifiedAppointmentService.createAppointment` ✅

3. **Appointment Service** (`unified-appointment-service.ts`):
   - Receives `referringProviderId` in data parameter ✅ (FIXED)
   - Passes to `LabOrderService.createOrder` ✅ (FIXED)

4. **Lab Order Service** (`lab-order-service.ts`):
   - Receives `referringProviderId` ✅
   - Saves to database: `referringProviderId: data.referringProviderId` ✅
   - Auto-creates commission ledger if provider specified ✅

### Testing

After this fix:

1. **Register a walk-in patient** with a referring provider
2. **Check the database**:
   ```sql
   SELECT
     id,
     orderNumber,
     referringProviderId,
     patientId,
     createdAt
   FROM lab_orders
   WHERE tenantId = '<your-tenant-id>'
   ORDER BY createdAt DESC
   LIMIT 1;
   ```
3. **Expected**: `referringProviderId` should now contain the provider ID
4. **Check commission ledger**:
   ```sql
   SELECT * FROM commission_ledger
   WHERE orderId = '<order_id>';
   ```
5. **Expected**: Commission ledger entry should be created with status "pending"

## Files Modified

1. `apps/diagnostic-center/components/front-desk/referring-provider-selection.tsx`
   - Added null checks in `calculateCommission()`
   - Fixed API response handling in `handleProviderSelect()`
   - Added warning message for missing commission settings
   - Added debug console logs

2. `apps/diagnostic-center/components/front-desk/registration-modal.tsx`
   - Added debug console logs

3. `packages/services/src/diagnostic/unified-appointment-service.ts` ⭐ **KEY FIXES**
   - **createAppointment method**:
     - Added `referringProviderId` to method signature (line 34)
     - Pass `referringProviderId` to `LabOrderService.createOrder` (line 285)
     - Pass `referringProviderId` to `ImagingOrderService.createOrder` (line 342)

## Coverage

The fix now covers **ALL** order creation scenarios:

### Walk-In Registration ✅

- ✅ Lab orders with referring provider
- ✅ Imaging orders with referring provider
- ✅ Mixed orders (lab + imaging) with referring provider
- **Flow**: Registration modal → `/api/queue/register` → `UnifiedAppointmentService.createAppointment` → Order services

### Scheduled Appointment Check-In ✅

- ✅ Lab orders with referring provider
- ✅ Imaging orders with referring provider
- ✅ Mixed orders (lab + imaging) with referring provider
- **Flow**: Registration modal → `/api/queue/register` (with appointmentId) → Direct order creation in API (lines 207, 227)
- **Note**: The API already handles this correctly by directly calling order services with `referringProviderId`

### Home Collection ✅

- ✅ Lab orders with referring provider (uses createAppointment)
- ✅ Imaging orders with referring provider (uses createAppointment)
- **Flow**: Registration modal → `/api/queue/register` → `UnifiedAppointmentService.createAppointment` → Order services

## Related Documentation

- Implementation Summary: `REFERRING-PROVIDER-IMPLEMENTATION-SUMMARY.md`
- Testing Guide: `REFERRING-PROVIDER-TESTING-GUIDE.md`
- Complete Status: `REFERRING-PROVIDER-COMPLETE.md`

---

**Status**:

- Issue 1 (toFixed error): ✅ FIXED
- Issue 2 (referringProviderId not saved): ✅ FIXED (ALL SCENARIOS)

**Date**: 2026-01-26
**Total Fix Time**: ~60 minutes

**Note**: Scheduled appointment check-in was already working correctly via the API's direct order creation path (lines 207, 227 in `/api/queue/register/route.ts`).
