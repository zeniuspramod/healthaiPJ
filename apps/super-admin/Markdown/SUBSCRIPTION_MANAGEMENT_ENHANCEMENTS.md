# Subscription Management Enhancements

## Overview
This document describes the enhancements made to the subscription management system to improve the user experience and ensure license consistency across tenants.

## Changes Implemented

### 1. Removed "Add Subscription" Button
**File:** `components/super-admin/tenant-subscription-info.tsx`

- Removed the "Add Subscription" button from the tenant details Subscriptions & Licenses tab
- Removed unused `CreateSubscriptionDialog` import and related state
- Simplified the card header to only show title and description
- Subscriptions should now be managed through the main subscriptions page or tenant creation wizard

**Rationale:** Simplifies the UI and prevents duplicate subscription creation workflows. Subscriptions should be managed centrally.

### 2. Enhanced Modify Subscription Dialog
**File:** `components/super-admin/modify-subscription-dialog.tsx`

**New Features:**
- Added subscription plan selector dropdown
- Fetches available subscription plans from `/api/subscription-plans?available=true`
- Displays included licenses preview when a plan is selected
- Shows license details (name and quantity) for the selected plan
- Updates subscription with new plan details including:
  - Plan ID
  - Plan name
  - Plan type
  - Price and currency
  - License type IDs

**UI Improvements:**
- Plan selector shows plan name, price, currency, and billing cycle
- Blue info box displays all licenses included in the selected plan
- Visual feedback with Shield icons for each license
- Clear indication that changing the plan will update licenses

**Validation:**
- Ensures a plan is selected before submission
- Validates end date is after start date
- Provides clear error messages

### 3. License Synchronization
**File:** `lib/services/subscription-service.ts`

**Enhanced `updateSubscription` Method:**
- Added support for `licenseTypeIds` in `UpdateSubscriptionData` interface
- Added support for `planId`, `planType`, `price`, and `currency` fields
- Automatically updates subscription licenses when plan changes:
  1. Deletes all existing subscription licenses
  2. Creates new licenses based on the selected plan's license types
  3. Returns updated subscription with populated licenses

**How It Works:**
```typescript
// When updating a subscription with a new plan:
1. Extract licenseTypeIds from update data
2. Update subscription details (plan name, type, price, etc.)
3. Delete existing subscription licenses
4. Create new subscription licenses from the plan's license types
5. Return subscription with updated licenses included
```

**Benefits:**
- Ensures licenses are always in sync with the subscription plan
- Prevents manual license management errors
- Automatic license updates when plan changes
- Maintains referential integrity between subscriptions and licenses

## Data Flow

```
User selects new plan in Modify Dialog
    ↓
Dialog fetches plan details with licenses
    ↓
User submits form
    ↓
PATCH /api/subscriptions/[id] with planId and licenseTypeIds
    ↓
SubscriptionService.updateSubscription()
    ↓
1. Update subscription details
2. Delete old subscription licenses
3. Create new subscription licenses
    ↓
TenantLicenseInfo component automatically reflects new licenses
```

## API Changes

### Modified Endpoint: `PATCH /api/subscriptions/[id]`

**New Request Body Fields:**
```typescript
{
  planId?: string           // ID of the subscription plan
  planName?: string         // Name of the plan
  planType?: string         // Type: free, basic, professional, enterprise
  price?: number            // Plan price
  currency?: string         // Currency code (USD, EUR, etc.)
  endDate?: string          // ISO date string
  billingCycle?: string     // monthly, quarterly, annually
  autoRenew?: boolean       // Auto-renewal flag
  licenseTypeIds?: string[] // Array of license type IDs to assign
}
```

**Response:**
Returns the updated subscription with populated licenses:
```typescript
{
  id: string
  tenantId: string
  planId: string
  planName: string
  planType: string
  price: number
  currency: string
  status: string
  startDate: string
  endDate: string
  billingCycle: string
  autoRenew: boolean
  licenses: [
    {
      id: string
      subscriptionId: string
      licenseTypeId: string
      licenseType: {
        id: string
        key: string
        name: string
        description: string
        category: string
      }
      quantity: number | null
    }
  ]
}
```

## Cache Invalidation Fix

**Problem:** After updating a subscription plan, the Licenses tab wasn't showing the updated licenses immediately.

**Root Cause:** The `TenantLicenseInfo` component uses SWR for data fetching with its own cache key (`/api/subscriptions?tenantId=${tenantId}&status=active`). When the subscription was updated, only the subscription list cache was invalidated, not the license cache.

**Solution:** Added global cache invalidation in `ModifySubscriptionDialog`:
```typescript
// Invalidate both subscription and license caches to force refresh
await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}&status=active`)
await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}`)
```

This ensures that both the subscription list and the license display refresh immediately after a plan change.

## Testing Recommendations

### Manual Testing
1. **Test Plan Selection:**
   - Open modify subscription dialog
   - Select different plans
   - Verify license preview updates correctly
   - Verify plan details (price, billing cycle) display correctly

2. **Test License Updates:**
   - Change subscription to a different plan
   - Verify success message mentions license updates
   - **Check Licenses tab immediately shows new licenses from the plan** (should update without page refresh)
   - Verify old licenses are removed
   - Verify license count matches the new plan

3. **Test Validation:**
   - Try submitting without selecting a plan
   - Try setting end date before start date
   - Verify appropriate error messages

### Automated Testing
Run the test script to verify license synchronization:
```bash
npx tsx scripts/test-subscription-license-sync.ts
```

This script will:
- Find a tenant with an active subscription
- Display current licenses
- Simulate changing to a different plan
- Verify licenses are updated correctly
- Rollback changes to restore original state

### Integration Testing
1. Create a tenant with a subscription
2. Modify the subscription to use a different plan
3. Verify licenses in the Licenses tab match the new plan
4. Check database to ensure:
   - Old subscription licenses are deleted
   - New subscription licenses are created
   - Subscription details are updated

## Future Enhancements

1. **Subscription Plan Management:**
   - Add ability to create/edit subscription plans from UI
   - Add plan versioning to track changes over time

2. **License Quantity Management:**
   - Allow adjusting license quantities within a plan
   - Add usage tracking for quantified licenses

3. **Subscription History:**
   - Track plan changes over time
   - Show audit log of subscription modifications

4. **Prorated Billing:**
   - Calculate prorated charges when changing plans mid-cycle
   - Generate invoices for plan changes

## Notes

- Subscriptions should only be created through the main subscriptions page or tenant wizard
- Changing a subscription plan will immediately update all associated licenses
- The tenant's license display will automatically reflect the new plan's licenses
- All changes are logged through the AuditService for compliance tracking
