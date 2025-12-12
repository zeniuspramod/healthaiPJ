# Visual Testing Guide - Tenant Hierarchy Display

## Purpose
This guide helps you manually verify that the Tenant Hierarchy page correctly displays specialties and integrations.

## Prerequisites
1. Super admin portal is running (`npm run dev`)
2. You have super admin credentials
3. At least one tenant exists with specialties and/or integrations assigned

## Test Steps

### 1. Navigate to Tenant Hierarchy Page
1. Log in to the super admin portal
2. Navigate to **Tenant Hierarchy** from the sidebar
3. You should see three columns:
   - Left: Filters
   - Center: Organization Tree
   - Right: Detail Panel (initially empty)

### 2. Select a Tenant
1. Click on any tenant in the Organization Tree
2. The Detail Panel on the right should populate with tenant information

### 3. Verify Specialties Display

**Expected Behavior**:
- Section header: "Specialties"
- If tenant has specialties:
  - Each specialty displayed in a gray card (`bg-gray-50`)
  - Specialty name in bold, dark blue text
  - Specialty description in smaller, muted text below the name
  - Example:
    ```
    ┌─────────────────────────────────┐
    │ Cardiology                      │
    │ Heart and cardiovascular system │
    └─────────────────────────────────┘
    ```
- If tenant has no specialties:
  - Message: "No specialties configured"

**What to Check**:
- ✅ Specialty names are visible
- ✅ Specialty descriptions are visible (if available)
- ✅ Cards have proper spacing and styling
- ✅ Empty state message appears when no specialties

### 4. Verify Integration Assignments Display

**Expected Behavior**:
- Section header: "Integration Assignments"
- If tenant has integrations:
  - Each integration in a gray card with icon
  - Integration template name in bold
  - Provider and category in smaller text (e.g., "CVS • pharmacy")
  - "Shared" badge if `isShared` is true
  - Example:
    ```
    ┌─────────────────────────────────┐
    │ 👥 CVS Pharmacy          [Shared]│
    │    CVS • pharmacy               │
    └─────────────────────────────────┘
    ```
- If tenant has no integrations:
  - Message: "No integrations configured"

**What to Check**:
- ✅ Integration template names are visible
- ✅ Provider and category are displayed
- ✅ Shared badge appears when applicable
- ✅ Empty state message appears when no integrations

### 5. Test Different Tenant Types

Test with tenants that have:
1. **Both specialties and integrations** - Both sections should display data
2. **Only specialties** - Specialties section shows data, integrations shows empty state
3. **Only integrations** - Integrations section shows data, specialties shows empty state
4. **Neither** - Both sections show empty state messages

### 6. Verify Navigation Links

Test that navigation links work correctly:
- ✅ "Full Details" button navigates to `/tenants/${tenantId}` (stays in new portal)
- ✅ Parent Organization link navigates to `/tenants/${parentId}` (stays in new portal)
- ✅ Links do NOT navigate to `/super-admin/tenants/...` (old portal)

### 7. Verify Other Sections Still Work

Ensure the fix didn't break other sections:
- ✅ Contact Information displays correctly
- ✅ Database Strategy displays correctly
- ✅ Parent Organization link works (if applicable)
- ✅ "Full Details" button navigates to tenant details page

## Expected Results Summary

| Scenario | Specialties Section | Integrations Section |
|----------|-------------------|---------------------|
| Has both | Shows specialty cards with names & descriptions | Shows integration cards with template details |
| Has specialties only | Shows specialty cards | "No integrations configured" |
| Has integrations only | "No specialties configured" | Shows integration cards |
| Has neither | "No specialties configured" | "No integrations configured" |

## Common Issues to Watch For

❌ **Issue**: Specialties show as `[object Object]` or undefined
✅ **Expected**: Specialty names and descriptions display correctly

❌ **Issue**: Integration template names are missing
✅ **Expected**: Template names, providers, and categories all display

❌ **Issue**: Empty sections show nothing
✅ **Expected**: Empty sections show appropriate messages

❌ **Issue**: TypeScript errors in console
✅ **Expected**: No errors in browser console

## Reporting Issues

If you find any issues:
1. Note which tenant ID you were viewing
2. Check browser console for errors
3. Take a screenshot of the issue
4. Note which section (specialties or integrations) has the problem

## Success Criteria

✅ All specialty names and descriptions display correctly
✅ All integration template details display correctly
✅ Empty states show appropriate messages
✅ No console errors
✅ UI is visually consistent with other sections
✅ Data updates when selecting different tenants
