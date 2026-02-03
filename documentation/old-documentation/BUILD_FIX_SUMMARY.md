# Build Issue Resolution - January 29, 2026

## Problem

Build was failing with "ScriptTarget12 is not defined" error after implementing animated homepage components.

## Root Cause Analysis

The issue was **NOT** with Next.js versions (tested 15.1.3, 15.1.4, 16.0.8, 16.1.1 - all failed).

The actual problem was **framer-motion type definitions** not accepting certain easing values:

- String values like `"easeOut"` and `"easeInOut"` were rejected
- Number arrays like `[0.4, 0.0, 0.2, 1]` were rejected
- The `Variants` type has strict requirements for the `ease` property

## Solution

1. **Pinned TypeScript version** to `5.6.3` (was `^5` which could pull newer versions)
2. **Removed ease properties** from animation variants that were causing type errors
3. **Used direct animation props** instead of variants for floating elements with `repeat: Infinity`

## Changes Made

- `apps/healthai/package.json`: Pinned TypeScript to 5.6.3
- `apps/healthai/components/marketing/AnimatedHeroSection.tsx`:
  - Removed `ease` properties from variants
  - Changed floating orbs to use direct `animate` props instead of variants

## Build Status

✅ **TypeScript check now passes**
⚠️ Build fails on environment variables (expected for production build without .env)

## Next Steps

1. Fix UI issues (cut-off cards, dashboard preview)
2. Test animations in browser
3. Verify all components render correctly
