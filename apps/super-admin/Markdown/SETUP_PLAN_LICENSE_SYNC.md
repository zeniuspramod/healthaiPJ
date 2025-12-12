# Setup: Plan License Synchronization

## Overview
This document explains how to enable automatic license synchronization when subscription plans are updated.

## Problem
When you update licenses in a subscription plan, tenants using that plan don't automatically get the updated licenses. They continue to see old licenses until you manually update their subscription.

## Solution Implemented
Added automatic propagation of license changes from plans to all active subscriptions using that plan.

## Setup Steps

### 1. Regenerate Prisma Client

The Prisma client needs to be regenerated to recognize the updated service methods.

**Stop any running development servers first**, then run:

```bash
cd super-admin-portal
npx prisma generate
```

If you get a permission error, try:
1. Close VS Code or any IDEs
2. Stop all Node processes
3. Run the command again

Or on Windows, run PowerShell as Administrator:
```powershell
cd super-admin-portal
npx prisma generate
```

### 2. Verify the Changes

After regenerating Prisma, verify there are no TypeScript errors:

```bash
npx tsc --noEmit
```

### 3. Test the Functionality

#### Manual Test:
1. Go to Subscription Plans page
2. Edit a plan and change its licenses
3. Go to a tenant using that plan
4. Check Subscriptions & Licenses tab
5. Verify the licenses match the updated plan

#### Automated Test:
```bash
npx tsx scripts/test-plan-license-propagation.ts
```

This will:
- Find a plan with active subscriptions
- Show current licenses
- Update the plan licenses
- Verify all subscriptions get updated
- Rollback changes

## How It Works

### Code Changes Made:

**File: `lib/services/subscription-plan-service.ts`**

1. **Added `syncLicensesToSubscriptions()` method:**
   - Finds all active subscriptions using a plan
   - Deletes old subscription licenses
   - Creates new subscription licenses from the plan

2. **Modified `update()` method:**
   - After updating plan licenses, automatically calls `syncLicensesToSubscriptions()`
   - Ensures all tenants get updated licenses immediately

### Data Flow:

```
Admin updates plan licenses
    ↓
SubscriptionPlanService.update()
    ↓
1. Update subscription_plan_licenses table
2. Call syncLicensesToSubscriptions()
    ↓
For each active subscription with this planId:
    ↓
1. Delete old subscription_licenses
2. Create new subscription_licenses
    ↓
All tenants now have updated licenses ✅
```

## Troubleshooting

### TypeScript Errors After Changes

If you see TypeScript errors about `subscriptionPlan` or `planId`:

1. Make sure Prisma client is regenerated:
   ```bash
   npx prisma generate
   ```

2. Restart your TypeScript server in VS Code:
   - Press `Ctrl+Shift+P`
   - Type "TypeScript: Restart TS Server"
   - Press Enter

3. If errors persist, try:
   ```bash
   rm -rf node_modules/.prisma
   npx prisma generate
   ```

### Licenses Not Updating

If licenses aren't updating after plan changes:

1. **Check if Prisma was regenerated:**
   ```bash
   ls node_modules/.prisma/client
   ```
   Should show recently modified files.

2. **Check subscription has planId:**
   ```sql
   SELECT id, planId, planName FROM subscriptions WHERE tenantId = 'xxx';
   ```
   If `planId` is NULL, the subscription won't receive updates.

3. **Check server logs:**
   Look for errors when updating the plan.

4. **Manually trigger sync:**
   You can call the sync method directly if needed (see test script for example).

### Permission Errors on Windows

If `npx prisma generate` fails with EPERM:

1. **Close all applications** that might be using the files:
   - VS Code
   - Command prompts
   - Node processes

2. **Run as Administrator:**
   - Right-click PowerShell
   - Select "Run as Administrator"
   - Navigate to project folder
   - Run `npx prisma generate`

3. **Alternative - Delete and regenerate:**
   ```powershell
   Remove-Item -Recurse -Force node_modules\.prisma
   npx prisma generate
   ```

## Verification Checklist

After setup, verify:

- [ ] Prisma client regenerated successfully
- [ ] No TypeScript errors in `subscription-plan-service.ts`
- [ ] Can update a subscription plan via API
- [ ] Subscriptions using that plan get updated licenses
- [ ] Test script runs successfully
- [ ] Manual test shows updated licenses in tenant UI

## Related Documentation

- `PLAN_LICENSE_PROPAGATION.md` - Detailed explanation of the feature
- `LICENSE_SYNC_FIX.md` - Related fix for subscription modification
- `SUBSCRIPTION_MANAGEMENT_ENHANCEMENTS.md` - Overall improvements

## Next Steps

After setup is complete:

1. Test with a real subscription plan
2. Monitor server logs for any errors
3. Consider adding notifications to tenants when licenses change
4. Add audit logging for license propagation events

## Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review server logs for errors
3. Run the test script to isolate the issue
4. Check database directly to verify data changes
