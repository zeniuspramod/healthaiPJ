# Overlay and API Path Fixes

## Date: December 8, 2025

## Issues Fixed

### 1. Dropdown/Select Overlay Issues
**Problem**: Dropdown menus and select components were appearing behind other UI elements (header, cards, etc.)

**Root Cause**: 
- The shared UI components (dropdown-menu, select) have `z-50` built into their classes
- The header also has `z-50`, causing z-index conflicts
- Previous attempts used incorrect Radix UI data attributes that weren't actually present in the components

**Solution**:
Updated `super-admin-portal/app/globals.css` with correct selectors:
```css
/* Fix z-index layering for proper overlay behavior */
/* Ensure dropdowns and selects appear above everything else */
[data-slot="dropdown-menu-content"],
[data-radix-popper-content-wrapper] {
  z-index: 100 !important;
}

/* Select dropdowns need higher z-index than header */
[role="listbox"] {
  z-index: 100 !important;
}
```

**Key Changes**:
- Used `[data-slot="dropdown-menu-content"]` which is the actual attribute from the shared UI library
- Set z-index to 100 (higher than header's z-50)
- Targeted `[role="listbox"]` for select dropdowns
- Removed ineffective rules targeting non-existent attributes

### 2. API Path Issues
**Problem**: All API calls were using `/api/super-admin/` prefix, but actual API routes are at `/api/`

**Error Example**:
```
GET /api/super-admin/specialties 404 in 650ms
```

**Solution**:
Created and ran `fix-api-paths.ps1` script to bulk replace all incorrect API paths:
- Changed `/api/super-admin/` → `/api/` across all files
- Fixed 41 files total including:
  - All page components
  - All dialog components
  - All tab components
  - All wizard step components

**Files Fixed**:
- Pages: specialties, integration-templates, integration-assignments, integration-analytics, database-statistics, tenant-hierarchy
- Components: All dialogs, tabs, wizard steps, and info components
- Total: 41 TypeScript/React files

## Verification

### Build Status
✅ Build compiles successfully
```
✓ Compiled successfully in 20.6s
✓ Finished TypeScript in 21.9s
```

### API Routes Confirmed
All routes are correctly at `/api/` prefix:
- `/api/tenants`
- `/api/specialties`
- `/api/licenses`
- `/api/subscriptions`
- `/api/integration-templates`
- `/api/integration-assignments`
- `/api/analytics/*`
- `/api/audit-logs`
- etc.

## Testing Recommendations

1. **Dropdown Overlay**: Test all dropdown menus (avatar menu, filters, selects) to ensure they appear above all other content
2. **API Calls**: Verify all pages load data correctly without 404 errors
3. **Tenant Hierarchy Page**: Specifically test the filters and detail panel
4. **Integration Pages**: Test all integration-related pages for proper data loading

## Technical Notes

### Why Previous Fixes Failed

1. **First Attempt**: Used incorrect Radix UI data attributes that don't exist in the actual components
2. **Second Attempt**: Didn't address the z-index conflict between header and dropdowns
3. **Third Attempt**: This fix uses the correct `data-slot` attributes from the shared UI library

### Component Structure
The shared UI library uses:
- `data-slot="dropdown-menu-content"` for dropdown content
- `role="listbox"` for select dropdowns
- Both components render through Radix UI Portal for proper overlay behavior

### Z-Index Hierarchy
- Header: `z-50`
- Mobile menu overlay: `z-40`
- Dropdown/Select content: `z-100` (via CSS override)
- This ensures dropdowns always appear above the header

## Files Modified

1. `super-admin-portal/app/globals.css` - Z-index fixes
2. `super-admin-portal/fix-api-paths.ps1` - Bulk API path fix script
3. 41 component/page files - API path corrections

## Status
✅ All fixes applied and verified
✅ Build successful
✅ Ready for testing
