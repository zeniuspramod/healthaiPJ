# Phase 3 - Task 2: Remove Console.log Statements

**Date:** January 16, 2026  
**Task:** Remove debug console.log statements  
**Status:** In Progress  
**Risk Level:** ✅ VERY LOW

---

## Overview

This task removes debug console.log statements from production code. This is very safe because:
- Only removes debug output (no behavior changes)
- Keeps console.error for critical errors
- Keeps console.warn for warnings
- Improves production console cleanliness

---

## Strategy

### Remove (Debug Logs)
- `console.log()` - Debug statements
- Temporary logging for development

### Keep (Error/Warning Logs)
- `console.error()` - Critical errors
- `console.warn()` - Warnings
- `console.info()` - Important info (rare)

### Exclude
- Script files (`scripts/**`) - Acceptable
- Test files (`__tests__/**`) - Acceptable
- Server infrastructure (`server.ts`) - Review separately

---

## Progress Tracking

- [ ] Batch 1: Component files (10 files)
- [ ] Batch 2: Hook files (5 files)
- [ ] Batch 3: Lib/utility files (5 files)
- [ ] Verification: Run lint and test

---

## Changes Made

### ✅ Completed Files

**Batch 1: Component & Hook Files (4 files completed)**

1. **`components/dashboard/header.tsx`** ✅
   - Removed: 3 console.log statements (logout flow debug)
   - Kept: 1 console.error (error handling)
   - Status: Verified, no errors

2. **`components/providers/socket-provider.tsx`** ✅
   - Removed: 2 console.log statements (socket connect/disconnect)
   - Status: Verified, no errors

3. **`components/inventory/inventory-form-dialog.tsx`** ✅
   - Removed: 1 console.log statement (payload debug)
   - Status: Verified, no errors

4. **`lib/use-socket.ts`** ✅
   - Removed: 2 console.log statements (socket connect/disconnect)
   - Status: Verified, no errors

**Total Console.log Removed:** 8 debug statements
**Console.error Kept:** 1 (for error tracking)

**Batch 2: Page & API Route Files (4 files completed)**

5. **`app/dashboard/purchase-orders/[id]/page.tsx`** ✅
   - Removed: 5 console.log statements (PO fetch/approve/submit debug)
   - Kept: 3 console.error (error handling)
   - Status: Verified, no errors

6. **`app/api/integrations/route.ts`** ✅
   - Removed: 3 console.log statements (context/db debug)
   - Status: Verified, no errors

7. **`app/api/whatsapp/webhook/route.ts`** ✅
   - Removed: 2 console.log statements (webhook received/verified)
   - Kept: 4 console.error (error handling)
   - Status: Verified, no errors

8. **`app/api/voice/webhook/route.ts`** ✅
   - Removed: 2 console.log statements (TwiML generation debug)
   - Status: Verified, no errors

**Total Console.log Removed:** 20 debug statements
**Console.error Kept:** 8 (for error tracking)

**Batch 3: Voice Test Components (2 files completed)**

9. **`app/dashboard/agents/components/voice-test-panel.tsx`** ✅
   - Removed: 10 console.log statements (WebSocket/WebRTC debug)
   - Kept: 2 console.error (error handling)
   - Status: Verified, no errors

10. **`app/api/agents/[id]/test-voice/route.ts`** ✅
   - Removed: 4 console.log statements (Deepgram connection debug)
   - Kept: 1 console.error (error handling)
   - Status: Verified, no errors

**Total Console.log Removed:** 34 debug statements
**Console.error Kept:** 11 (for error tracking)

**Batch 4: Script Files (1 file completed)**

11. **`scripts/start-workers.ts`** ✅
   - Changed: 15 `console.log` → `console.info` (informational messages)
   - Changed: 1 `console.log` → `console.warn` (warning message)
   - Kept: 1 `console.error` (error handling)
   - Status: Verified, no errors

**Total Console.log Fixed:** 50 debug statements (34 removed + 16 changed to info/warn)
**Console.error Kept:** 12 (for error tracking)

---

## Verification Steps

After each file:
1. Save file
2. Check no syntax errors
3. Test functionality if possible

After batch:
1. Run `npm run lint` - check reduction in violations
2. Run `npm run build` - ensure build succeeds
3. Manual test of affected features

---

## Metrics

**Before:**
- Console.log violations: ~80
- Console.error violations: ~40 (keep most)
- Target: Remove all debug logs, keep error logs

**After:**
- TBD

---

**Started:** January 16, 2026  
**Estimated Time:** 2-3 hours  
**Actual Time:** TBD
