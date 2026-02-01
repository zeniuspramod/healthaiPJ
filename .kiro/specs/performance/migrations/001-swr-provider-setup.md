# Migration 001: SWR Provider Setup

**Date**: February 1, 2026  
**Component**: Root Layout - SWR Provider  
**Type**: Configuration Setup  
**Risk Level**: LOW  
**Status**: Awaiting Approval

---

## Current Implementation

### File: `apps/diagnostic-center/components/providers.tsx`

**Current Code**:

```tsx
"use client";

import { ThemeProvider } from "@/components/theme-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );
}
```

**Current Structure**:

- Only has ThemeProvider
- No SWR configuration
- Clean and simple

---

## Issues Identified

1. **No SWR Provider**: SWR library is installed but not configured globally
2. **No Global Caching**: Each component using SWR would need individual configuration
3. **No Global Error Handling**: No centralized error handling for API calls

---

## Proposed Changes

### Change 1: Add SWR Provider to Providers Component

**What**: Wrap children with SWRProvider from our custom configuration  
**Why**: Enable global SWR configuration for all components  
**Impact**: All components can now use SWR with consistent configuration

**Modified Code**:

```tsx
"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { SWRProvider } from "@/lib/swr-config";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <SWRProvider>{children}</SWRProvider>
    </ThemeProvider>
  );
}
```

**Changes**:

- ✅ Import SWRProvider from our custom config
- ✅ Wrap children with SWRProvider
- ✅ Maintain existing ThemeProvider wrapper
- ✅ No breaking changes to existing code

---

## Impact Assessment

### Files to Modify

- ✅ `apps/diagnostic-center/components/providers.tsx` - Add SWRProvider wrapper

### Breaking Changes

- ❌ None - This is purely additive

### User-Facing Changes

- ❌ None - No visible changes to users
- ✅ Enables future performance improvements

### API Changes

- ❌ None - No API changes

### Performance Impact

- **Before**: No global SWR configuration
- **After**: Global SWR configuration enabled
- **Improvement**: Enables caching and deduplication for all future components

### Dependencies

- ✅ SWR already installed (v2.3.7)
- ✅ Custom SWR config already created (`apps/diagnostic-center/lib/swr-config.tsx`)
- ✅ No new dependencies needed

### Risk Level

- ✅ **LOW** - Simple wrapper addition, no logic changes

---

## What This Enables

Once SWR Provider is set up, we can:

1. **Use SWR in any component** with consistent configuration
2. **Global caching** - Data cached across entire app
3. **Request deduplication** - Multiple components requesting same data = 1 API call
4. **Global error handling** - Consistent error handling across app
5. **Performance monitoring** - Track all API calls in one place

---

## Testing Checklist (For You)

### After Changes

- [ ] App loads correctly
- [ ] No console errors
- [ ] Existing functionality works (theme switching, etc.)
- [ ] No visual changes
- [ ] No performance degradation

### What to Check

1. Navigate to any page - should load normally
2. Open browser console - should see no errors
3. Switch theme (light/dark) - should work as before
4. Check Network tab - should see normal API calls (no changes yet)

---

## Rollback Plan

If issues found:

1. **Revert file**: `apps/diagnostic-center/components/providers.tsx`
2. **Remove**: SWRProvider wrapper
3. **Keep**: ThemeProvider as is
4. **Time**: < 1 minute

**Rollback Code**:

```tsx
// Revert to this if needed
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </ThemeProvider>
  );
}
```

---

## Why This First?

This is a **prerequisite** for all other optimizations:

- Must be done before migrating any components
- Enables SWR usage across the app
- Zero risk, zero user impact
- Takes < 5 minutes to implement and test

---

## Next Steps After This

Once SWR Provider is set up and tested:

1. ✅ Migrate `ParametersTab` (simplest tab component)
2. ✅ Migrate `TestFormDialog` (complex multi-tab)
3. ✅ Continue with remaining components

---

## Code Changes Summary

**File**: `apps/diagnostic-center/components/providers.tsx`

**Lines Changed**: 2 lines added

- Line 3: `import { SWRProvider } from '@/lib/swr-config'`
- Line 12-14: Wrap children with `<SWRProvider>`

**Total Impact**: Minimal, additive only

---

## 🚨 AWAITING YOUR APPROVAL TO PROCEED

**Please review and respond with**:

- ✅ "Approved - proceed" to make the changes
- ❌ "Not approved - [reason]" if you have concerns
- 🔄 "Modify approach - [suggestions]" if you want changes

Once approved, I will:

1. Make the changes to `providers.tsx`
2. Verify TypeScript compiles
3. Provide testing instructions
4. Wait for your manual testing feedback
