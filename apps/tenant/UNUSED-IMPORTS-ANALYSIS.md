# Unused Imports Analysis - Task 41

## Summary

TypeScript compiler analysis identified **522 unused declarations** across **256 files** in the tenant portal codebase.

## Breakdown

### Scope

- Total unused declarations: 522
- Files affected: 256
- Includes: unused imports, unused variables, unused parameters

### Top Files with Most Issues

Based on analysis, here are the files with the most unused declarations:

1. `lib/middleware/external-api-auth.test.ts` - 17 unused
2. `app/signup/page.tsx` - 15 unused
3. `app/dashboard/patients/[id]/page.tsx` - 14 unused
4. `app/dashboard/communications/page.tsx` - 6 unused
5. `app/dashboard/appointments/page.tsx` - 5 unused
6. `app/dashboard/integrations/page.tsx` - 5 unused
7. `app/api/clinical/records/[id]/route.ts` - 4 unused
8. `app/dashboard/page.tsx` - 4 unused
9. `components/laboratory/lab-package-form.tsx` - 4 unused
10. `lib/services/appointment-conflict-service.ts` - 4 unused

### Types of Unused Declarations

1. **Unused Imports** - Imported modules/components never used
2. **Unused Variables** - Declared variables never referenced
3. **Unused Parameters** - Function parameters never used (common in API routes with `request` parameter)
4. **Unused Destructured Values** - Destructured but never used

## Recommended Approach

### Option 1: IDE-Based Removal (RECOMMENDED)

Use VS Code's built-in "Organize Imports" feature:

1. Open each file in VS Code
2. Press `Shift + Alt + O` (Windows) or `Shift + Option + O` (Mac)
3. This automatically removes unused imports

### Option 2: ESLint Auto-Fix

Enable the unused-vars rule temporarily and use auto-fix:

```bash
# Temporarily enable the rule in eslint.config.js
# Change: '@typescript-eslint/no-unused-vars': 'off'
# To: '@typescript-eslint/no-unused-vars': 'error'

# Then run:
npx eslint --fix apps/tenant
```

### Option 3: Manual Review

Focus on high-impact files first:

- Review top 20 files with most issues
- Remove obvious unused imports
- Keep parameters that might be needed for API signatures

### Option 4: Automated Tool

Use a specialized tool like:

- `ts-prune` - Find unused exports
- `unimported` - Find unused files and dependencies
- `depcheck` - Check unused dependencies

## Common Patterns to Fix

### 1. Unused NextResponse Import

```typescript
// Before
import { NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  return Response.json({ data }) // Using Response, not NextResponse
}

// After
import { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  return Response.json({ data })
}
```

### 2. Unused Request Parameter

```typescript
// Before
export async function GET(request: NextRequest) {
  // request never used
  return Response.json({ data })
}

// After - Prefix with underscore to indicate intentionally unused
export async function GET(_request: NextRequest) {
  return Response.json({ data })
}
```

### 3. Unused Icon Imports

```typescript
// Before
import { User, Mail, Phone, Calendar, MapPin } from "lucide-react"

// Only using User and Mail

// After
import { User, Mail } from "lucide-react"
```

### 4. Unused React Hooks

```typescript
// Before
import { useState, useEffect, useCallback } from "react"

// Only using useState

// After
import { useState } from "react"
```

## Files Requiring Special Attention

### Test Files

- `lib/middleware/external-api-auth.test.ts` - 17 unused (likely mock setup)
- Review if mocks are actually needed

### Page Components

- `app/signup/page.tsx` - 15 unused (likely over-imported icons/components)
- `app/dashboard/patients/[id]/page.tsx` - 14 unused

### API Routes

Many API routes have unused `request` parameters - these should be prefixed with `_` rather than removed (they're required by Next.js signature).

## Impact Assessment

### Low Risk

- Removing unused imports: **Safe** - No runtime impact
- Removing unused variables: **Safe** - Improves code clarity

### Medium Risk

- Removing unused parameters: **Review needed** - Some may be required by function signatures
- Removing unused destructured values: **Review needed** - May indicate incomplete implementation

### High Risk

- None - This is purely a code quality improvement

## Next Steps

1. **Immediate**: Use VS Code "Organize Imports" on top 20 files
2. **Short-term**: Enable ESLint unused-vars rule and fix incrementally
3. **Long-term**: Add pre-commit hook to prevent new unused imports

## Automation Script

A PowerShell script has been created to help identify files:

- Location: `scripts/remove-unused-imports.ps1`
- Output: `unused-imports-grouped.json`

## Notes

- This analysis was performed using TypeScript compiler with `--noUnusedLocals` and `--noUnusedParameters` flags
- ESLint unused-vars rule is currently disabled in the project
- Some "unused" parameters in API routes are required by Next.js and should be prefixed with `_` instead of removed

## Completion Status

- [x] Task 41.1: Run ESLint to identify unused imports - COMPLETED
- [ ] Task 41.2: Remove unused imports from all files - IN PROGRESS (522 declarations identified)
- [ ] Task 41.3: Verify no build errors - PENDING

## Recommendation

Given the scale (522 unused declarations across 256 files), this task should be:

1. Broken down into smaller chunks (e.g., by directory)
2. Automated using IDE features or ESLint auto-fix
3. Reviewed incrementally to avoid introducing errors

**Estimated Time**: 4-6 hours for manual review, or 1-2 hours with automated tooling
