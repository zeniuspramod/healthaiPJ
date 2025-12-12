# Subscription Page and Dialog Fixes

## Overview
Fixed two critical issues with the subscription management system:
1. Subscriptions page was showing tenant subscriptions instead of subscription plans
2. Create Subscription dialog had an unnecessary tenant dropdown

## Changes Made

### 1. Subscriptions Page (`app/subscriptions/page.tsx`)

**Before:**
- Fetched tenant subscriptions (assignments of plans to tenants)
- Showed columns: Tenant, Plan, Status, Billing Cycle, Price, Start Date, End Date
- Used `useSubscriptions` hook with status filter
- Displayed "No subscriptions found" when empty

**After:**
- Fetches subscription plans (templates) from `/api/subscription-plans`
- Shows columns: Plan Name, Type, Price, Billing Cycle, Included Licenses, Actions
- Uses direct API call with `useState` and `useEffect`
- Displays "No subscription plans found" when empty
- Shows included licenses as badges (up to 3, with "+X more" indicator)
- Updated page description to "Manage subscription plan templates"

### 2. Create Subscription Dialog (`components/super-admin/create-subscription-dialog.tsx`)

**Before:**
- Title: "Create New Subscription"
- Description: "Create a subscription plan for a tenant"
- Had tenant dropdown (required field)
- Had start date and end date fields
- Had auto-renew checkbox
- Posted to `/api/subscriptions`
- Form included: tenantId, planName, startDate, endDate, autoRenew

**After:**
- Title: "Create Subscription Plan Template"
- Description: "Create a reusable subscription plan that can be assigned to tenants"
- Removed tenant dropdown completely
- Removed start date and end date fields (these are set when assigning to tenant)
- Removed auto-renew checkbox
- Posts to `/api/subscription-plans`
- Form includes: name, description, planType, price, currency, billingCycle, licenseTypeIds
- Simplified interface - no longer needs `preselectedTenantId` prop

## API Endpoints Used

### Subscriptions Page
- `GET /api/subscription-plans` - Fetches all subscription plan templates

### Create Dialog
- `GET /api/licenses/catalog` - Fetches available license types
- `POST /api/subscription-plans` - Creates a new subscription plan template

## User Experience Improvements

1. **Clearer Purpose**: The subscriptions page now clearly shows it's for managing plan templates, not individual tenant subscriptions
2. **Simplified Creation**: Creating a plan no longer requires selecting a tenant upfront
3. **Better Visualization**: Included licenses are shown as badges for quick reference
4. **Consistent Workflow**: Aligns with the design where plans are created first, then assigned to tenants later

## Related Components

The subscription plans created here are used in:
- **Tenant Onboarding Wizard** (`components/super-admin/wizard-steps/licenses-step.tsx`) - Shows plans in dropdown during tenant creation
- **Tenant Details Page** - Will allow assigning plans to existing tenants (future implementation)

## Testing

To test these changes:
1. Navigate to Subscriptions page
2. Click "Create Subscription" button
3. Fill in plan details (no tenant selection required)
4. Select licenses to include
5. Submit - plan should appear in the table
6. Open tenant wizard and verify the plan appears in the licenses step dropdown

## Edit and Delete Functionality

Added full edit and delete capabilities for subscription plans:

### New Components
- **EditSubscriptionPlanDialog** (`components/super-admin/edit-subscription-plan-dialog.tsx`)
  - Pre-populates form with existing plan data
  - Allows updating all plan fields
  - Manages license selection with checkboxes
  - Validates input before submission

### New API Endpoints
- **GET /api/subscription-plans/[id]** - Fetches a single subscription plan
- **PUT /api/subscription-plans/[id]** - Updates an existing subscription plan
  - Validates all required fields
  - Updates plan details and license associations
  - Returns updated plan with license types
- **DELETE /api/subscription-plans/[id]** - Deletes a subscription plan
  - Prevents deletion if active subscriptions exist
  - Returns success message

### Subscriptions Page Updates
- Actions column now has dropdown menu with Edit and Delete options
- **Edit**: Opens edit dialog with plan data pre-loaded
- **Delete**: Shows confirmation dialog before deletion
  - Warns if plan has active subscriptions
  - Prevents deletion if subscriptions exist
  - Shows loading state during deletion
- After successful edit/delete, table refreshes automatically

## Date
December 9, 2025
