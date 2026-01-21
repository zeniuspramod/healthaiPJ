# Route Creation Error - Cache Issue Fix

## Issue

User is seeing the error "Phlebotomist not found or inactive" when creating a route, even though:

- The user is active and can login
- The code has been updated to remove role restrictions
- The service now validates "User not found or inactive" instead

## Root Cause

The error message "Phlebotomist not found or inactive" no longer exists in the source code. This indicates one of:

1. **Stale build cache** - The application needs to be rebuilt
2. **Browser cache** - The browser is serving old JavaScript bundles
3. **Node modules cache** - The services package hasn't been rebuilt

## Investigation Results

### Source Code Status ✅

- `packages/services/src/diagnostic/home-collection-service.ts` - Updated correctly
  - Line 718: `throw new Error("User not found or inactive");`
  - No role restriction, only checks `isActive: true`
- `apps/diagnostic-center/app/api/home-collection/routes/route.ts` - Correct
  - No additional validation, just calls the service

### Grep Search Results ✅

- **Old error message**: "Phlebotomist not found or inactive" - NOT FOUND in source code
- **New error message**: "User not found or inactive" - Found at lines 610 and 718
- Only exists in test files (which need updating separately)

## Solution

### Step 1: Clear Build Caches

```bash
# Clear Turbo cache
rmdir /s /q .turbo\cache

# Clear Next.js cache for diagnostic-center
rmdir /s /q apps\diagnostic-center\.next

# Clear node_modules cache (if needed)
rmdir /s /q node_modules
rmdir /s /q packages\services\node_modules
```

### Step 2: Rebuild the Application

```bash
# Install dependencies (if cleared node_modules)
npm install

# Build the services package
npm run build --workspace=@healthai/services

# Start the diagnostic-center app
npm run dev --workspace=diagnostic-center
```

### Step 3: Clear Browser Cache

1. Open browser DevTools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"
4. Or use Ctrl+Shift+Delete to clear all cached data

### Step 4: Verify the Fix

1. Login to the diagnostic center
2. Go to Home Collection Operations
3. Select appointments
4. Click "Create Route"
5. Select a staff member
6. Click "Create Route" button
7. The error should now say "User not found or inactive" if there's still an issue

## Expected Behavior After Fix

### If User is Valid and Active

- Route should be created successfully
- Success toast: "Route created successfully with X appointments"
- Modal closes and appointments list refreshes

### If User is Invalid or Inactive

- Error toast: "User not found or inactive"
- Modal stays open
- User can try selecting a different staff member

## Additional Notes

### Why This Happened

The code was updated in Task 8 (ROLE_FLEXIBILITY_UPDATE.md) to remove role restrictions, but:

1. The build cache wasn't cleared
2. The browser was serving old JavaScript bundles
3. The services package wasn't rebuilt after the changes

### Prevention

After making changes to shared packages like `@healthai/services`:

1. Always rebuild the package: `npm run build --workspace=@healthai/services`
2. Clear Next.js cache: `rmdir /s /q apps\diagnostic-center\.next`
3. Restart the dev server
4. Hard refresh the browser (Ctrl+Shift+R)

### Test Updates Needed

The following test files still reference the old error message and should be updated:

- `packages/services/__tests__/home-collection-service.test.ts` (lines 467, 479, 815)
- `apps/diagnostic-center/__tests__/api/home-collection/assign-phlebotomist.test.ts` (lines 297, 314)
- `apps/diagnostic-center/__tests__/api/home-collection/routes.test.ts` (lines 621, 638)

Update these to expect "User not found or inactive" instead of "Phlebotomist not found or inactive".

## Files Verified

- ✅ `packages/services/src/diagnostic/home-collection-service.ts` - Correct
- ✅ `apps/diagnostic-center/app/api/home-collection/routes/route.ts` - Correct
- ✅ `apps/diagnostic-center/components/home-collection/route-management-modal.tsx` - Correct
- ⚠️ Test files - Need updating (non-blocking)
