# License Synchronization Fix

## Problem
When modifying a subscription plan in the Subscriptions & Licenses tab, the licenses displayed in the Licenses section were not updating to reflect the new plan's licenses.

## Root Cause
The issue was caused by **SWR cache not being invalidated** for the license data when the subscription was updated.

### How the Components Work:
1. **TenantSubscriptionInfo** component:
   - Fetches subscriptions using: `/api/subscriptions?tenantId=${tenantId}`
   - Has its own SWR cache

2. **TenantLicenseInfo** component:
   - Fetches active subscription with licenses using: `/api/subscriptions?tenantId=${tenantId}&status=active`
   - Has a **separate** SWR cache

3. **ModifySubscriptionDialog** component:
   - Updates the subscription via PATCH request
   - Calls `onSuccess()` which only invalidates the subscription list cache
   - **Did not invalidate the license cache**

### The Problem Flow:
```
User changes plan in ModifySubscriptionDialog
    ↓
PATCH /api/subscriptions/[id] updates database
    ↓
Backend deletes old licenses and creates new ones ✅
    ↓
onSuccess() calls mutate() in TenantSubscriptionInfo ✅
    ↓
TenantSubscriptionInfo refreshes and shows updated plan ✅
    ↓
TenantLicenseInfo still shows OLD licenses from cache ❌
```

## Solution
Added **global cache invalidation** in the `ModifySubscriptionDialog` component to force both caches to refresh.

### Code Changes:

**File:** `components/super-admin/modify-subscription-dialog.tsx`

```typescript
import useSWR, { mutate as globalMutate } from "swr"

// ... in handleSubmit after successful update:

toast({
  title: "Success",
  description: "Subscription plan updated successfully. Licenses have been updated to match the new plan.",
})

// Invalidate both subscription and license caches to force refresh
await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}&status=active`)
await globalMutate(`/api/subscriptions?tenantId=${subscription.tenantId}`)

onSuccess()
onOpenChange(false)
```

### How It Works:
1. `globalMutate()` is SWR's global cache invalidation function
2. It invalidates the cache for the specified key across all components
3. Both cache keys are invalidated:
   - `/api/subscriptions?tenantId=${tenantId}&status=active` - used by TenantLicenseInfo
   - `/api/subscriptions?tenantId=${tenantId}` - used by TenantSubscriptionInfo
4. Both components automatically refetch their data
5. UI updates immediately with new licenses

### The Fixed Flow:
```
User changes plan in ModifySubscriptionDialog
    ↓
PATCH /api/subscriptions/[id] updates database
    ↓
Backend deletes old licenses and creates new ones ✅
    ↓
globalMutate() invalidates license cache ✅
    ↓
globalMutate() invalidates subscription cache ✅
    ↓
TenantLicenseInfo automatically refetches ✅
    ↓
TenantSubscriptionInfo automatically refetches ✅
    ↓
Both components show updated data immediately ✅
```

## Verification

### Manual Testing:
1. Open a tenant's details page
2. Go to Subscriptions & Licenses tab
3. Note the current licenses displayed
4. Click "Modify" on the subscription
5. Select a different subscription plan
6. Observe the license preview in the dialog
7. Click "Update Subscription"
8. **Verify the Licenses section immediately updates** without page refresh
9. Verify the licenses match the new plan

### Automated Testing:
Run the test script:
```bash
cd super-admin-portal
npx tsx scripts/test-subscription-license-sync.ts
```

This will verify that:
- Licenses are deleted when plan changes
- New licenses are created from the new plan
- License count matches the plan
- Changes are properly rolled back

## Technical Details

### SWR Cache Keys:
SWR uses the fetch URL as the cache key. Different URLs = different caches.

- `TenantSubscriptionInfo`: `/api/subscriptions?tenantId=123`
- `TenantLicenseInfo`: `/api/subscriptions?tenantId=123&status=active`

These are **different cache keys**, so updating one doesn't affect the other.

### Global Mutate vs Local Mutate:
- **Local mutate** (from `useSWR` hook): Only invalidates cache for that specific component
- **Global mutate** (imported separately): Invalidates cache globally for any component using that key

### Why Both Keys?
We invalidate both keys to ensure:
1. The subscription list refreshes (shows updated plan name, price, etc.)
2. The license display refreshes (shows updated licenses)

## Related Files
- `components/super-admin/modify-subscription-dialog.tsx` - Dialog with cache invalidation
- `components/super-admin/tenant-subscription-info.tsx` - Subscription list component
- `components/super-admin/tenant-license-info.tsx` - License display component
- `lib/services/subscription-service.ts` - Backend service that updates licenses
- `scripts/test-subscription-license-sync.ts` - Test script

## Future Improvements
1. Consider using a single cache key for both components
2. Add optimistic UI updates for instant feedback
3. Add loading states during cache revalidation
4. Consider using SWR's `mutate` with data parameter to avoid refetch
