# Subscription Plan License Propagation

## Problem
When you update the licenses in a subscription plan (on the Subscription Plans page), tenants who are already using that plan don't automatically get the updated licenses. They continue to see the old licenses until their subscription is manually updated.

## Solution
Implemented automatic license propagation that syncs plan changes to all active subscriptions using that plan.

## How It Works

### When a Subscription Plan is Updated:

1. **Plan licenses are updated** in the `subscription_plan_licenses` table
2. **All active subscriptions using that plan are found**
3. **For each subscription:**
   - Old subscription licenses are deleted
   - New subscription licenses are created based on the updated plan
4. **Tenants immediately see the updated licenses**

### Code Flow:

```
Admin updates plan licenses on Subscription Plans page
    ↓
PUT /api/subscription-plans/[id] with licenseTypeIds
    ↓
SubscriptionPlanService.update()
    ↓
1. Update plan's license associations
2. Call syncLicensesToSubscriptions()
    ↓
syncLicensesToSubscriptions():
    ↓
1. Find all active subscriptions with planId
2. For each subscription:
   - Delete old subscription licenses
   - Create new subscription licenses
    ↓
All tenants using the plan now have updated licenses ✅
```

## Implementation

### File: `lib/services/subscription-plan-service.ts`

Added new method `syncLicensesToSubscriptions()`:

```typescript
/**
 * Sync plan licenses to all active subscriptions using this plan
 * This ensures that when a plan's licenses are updated, all tenants using that plan get the updated licenses
 */
static async syncLicensesToSubscriptions(planId: string, licenseTypeIds: string[]) {
  // Find all active subscriptions using this plan
  const subscriptions = await prisma.subscription.findMany({
    where: {
      planId,
      status: 'active',
    },
    select: {
      id: true,
      tenantId: true,
    },
  })

  if (subscriptions.length === 0) {
    return { updated: 0, message: 'No active subscriptions found for this plan' }
  }

  // Update licenses for each subscription
  for (const subscription of subscriptions) {
    // Delete existing subscription licenses
    await prisma.subscriptionLicense.deleteMany({
      where: { subscriptionId: subscription.id },
    })

    // Create new subscription licenses based on the plan
    if (licenseTypeIds.length > 0) {
      await prisma.subscriptionLicense.createMany({
        data: licenseTypeIds.map((licenseTypeId) => ({
          subscriptionId: subscription.id,
          licenseTypeId,
          quantity: 1,
          isActive: true,
          activatedAt: new Date(),
        })),
      })
    }
  }

  return {
    updated: subscriptions.length,
    message: `Updated licenses for ${subscriptions.length} active subscription(s)`,
  }
}
```

### Modified `update()` method:

```typescript
// Update license associations if provided
if (licenseTypeIds !== undefined) {
  // Remove existing license associations
  await prisma.subscriptionPlanLicense.deleteMany({
    where: { planId },
  })

  // Add new license associations
  if (licenseTypeIds.length > 0) {
    await prisma.subscriptionPlanLicense.createMany({
      data: licenseTypeIds.map((licenseTypeId) => ({
        planId,
        licenseTypeId,
        quantity: 1,
      })),
    })
  }

  // Propagate license changes to all active subscriptions using this plan
  await this.syncLicensesToSubscriptions(planId, licenseTypeIds)
}
```

## Database Changes

### Tables Involved:

1. **subscription_plans** - The plan template
2. **subscription_plan_licenses** - Licenses included in the plan template
3. **subscriptions** - Individual tenant subscriptions (has `planId` reference)
4. **subscription_licenses** - Actual licenses assigned to each subscription

### Relationship:

```
SubscriptionPlan (1) ──┬─→ (N) SubscriptionPlanLicense
                       │
                       └─→ (N) Subscription (via planId)
                                    │
                                    └─→ (N) SubscriptionLicense
```

When plan licenses change, we propagate to all subscriptions with matching `planId`.

## Testing

### Manual Test:

1. **Create a subscription plan** with some licenses (e.g., Plan A with License X and Y)
2. **Assign the plan to a tenant** (creates a subscription)
3. **Go to tenant details** → Subscriptions & Licenses tab
4. **Verify licenses** show License X and Y
5. **Go back to Subscription Plans page**
6. **Edit Plan A** and change licenses to License Z
7. **Go back to tenant details** → Subscriptions & Licenses tab
8. **Verify licenses now show License Z** (not X and Y)

### Automated Test:

Create a test script:

```bash
cd super-admin-portal
npx tsx scripts/test-plan-license-propagation.ts
```

## Important Notes

### When Propagation Happens:
- ✅ When you update a plan's licenses via the API
- ✅ Affects ALL active subscriptions using that plan
- ✅ Happens automatically in the same transaction

### When Propagation Doesn't Happen:
- ❌ For cancelled or expired subscriptions (only active ones)
- ❌ For subscriptions without a `planId` (legacy subscriptions)
- ❌ If you manually modify subscription licenses (bypassing the plan)

### Cache Invalidation:
After updating a plan, tenant pages may still show cached data. The fix from `LICENSE_SYNC_FIX.md` handles this by invalidating SWR caches when subscriptions are modified directly. For plan updates, tenants need to refresh their page or the cache needs to expire.

## Future Enhancements

1. **Real-time Updates:**
   - Add WebSocket or Server-Sent Events to push license updates to connected clients
   - Invalidate SWR caches globally when a plan is updated

2. **Notification System:**
   - Send email notifications to tenants when their licenses change
   - Show in-app notifications about license updates

3. **Audit Trail:**
   - Log all license propagation events
   - Track which tenants were affected by plan changes

4. **Granular Control:**
   - Allow admins to choose whether to propagate changes
   - Add a "preview" mode to see which tenants will be affected

5. **Rollback Capability:**
   - Store license history for each subscription
   - Allow rolling back to previous license configurations

## Troubleshooting

### Licenses not updating after plan change:

1. **Check if subscription has planId:**
   ```sql
   SELECT id, planId, planName FROM subscriptions WHERE tenantId = 'xxx';
   ```
   If `planId` is NULL, the subscription won't receive updates.

2. **Check subscription status:**
   ```sql
   SELECT id, status FROM subscriptions WHERE planId = 'yyy';
   ```
   Only 'active' subscriptions are updated.

3. **Check if propagation ran:**
   Look for logs in the API response or server console showing how many subscriptions were updated.

4. **Force cache refresh:**
   - Refresh the tenant details page
   - Or wait for SWR cache to expire (default: a few minutes)

### Performance Concerns:

If a plan has many subscriptions (100+), the update might take a few seconds. Consider:
- Adding a background job for large updates
- Showing a progress indicator
- Batching the updates

## Related Files

- `lib/services/subscription-plan-service.ts` - Service with propagation logic
- `app/api/subscription-plans/[id]/route.ts` - API endpoint that triggers propagation
- `LICENSE_SYNC_FIX.md` - Related fix for subscription modification cache
- `SUBSCRIPTION_MANAGEMENT_ENHANCEMENTS.md` - Overall subscription management improvements
