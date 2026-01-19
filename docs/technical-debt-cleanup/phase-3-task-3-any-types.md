# Phase 3 - Task 3: Fix `any` Types

**Date:** January 16, 2026  
**Task:** Replace `any` types with proper TypeScript types  
**Status:** In Progress  
**Risk Level:** ⚠️ MEDIUM (requires understanding data structures)

---

## Overview

This task replaces `any` types with proper TypeScript types. This improves:
- Type safety and compile-time error detection
- IDE autocomplete and IntelliSense
- Code documentation and maintainability
- Catches bugs at compile time instead of runtime

---

## Strategy

### Approach
1. Identify the actual data structure being used
2. Create proper interface/type definitions
3. Replace `any` with the specific type
4. Use generics (`<T>`) when type is truly dynamic
5. Verify no type errors after changes

### Priority
- HIGH: Service layer, API routes, database operations
- MEDIUM: Components, hooks, utilities
- LOW: Test files, scripts

---

## Progress Tracking

- [x] Batch 1: Socket types (2 files) - **COMPLETED**
- [ ] Batch 2: Component files (10 files)
- [ ] Batch 3: Service layer (15 files)
- [ ] Batch 4: API routes (10 files)
- [ ] Verification: Run lint and build

---

## Changes Made

### ✅ Completed Files

**Batch 1: Socket Types (2 files completed)**

1. **`lib/socket/socket-types.ts`** ✅
   - Created proper base types:
     - `QueueItem` interface (replaces `any[]` in QueueUpdatedEvent)
     - `VerificationResult` interface (replaces `any` in VerificationNewEvent, VerificationCriticalEvent)
     - `SampleDetails` interface (replaces `any` in SampleCollectedEvent)
     - `DashboardStats` interface (replaces `any` in StatsUpdatedEvent)
     - `Appointment` interface (replaces `any` in AppointmentCreatedEvent, AppointmentUpdatedEvent)
   - Fixed: 9 `any` types → proper interfaces
   - Status: Verified, no errors

2. **`lib/use-socket.ts`** ✅
   - Created `User` interface for user state
   - Changed `useState<any>` → `useState<User | null>`
   - Changed callback types to use generics: `(data: any)` → `<T = unknown>(data: T)`
   - This allows callers to specify their expected type while maintaining flexibility
   - Fixed: 5 `any` types → proper types/generics
   - Status: Verified, no errors

**Total `any` Types Fixed:** 14

---

## Verification Steps

After each file:
1. Save file
2. Check no type errors
3. Verify IDE autocomplete works
4. Test functionality if possible

After batch:
1. Run `npm run lint` - check reduction in violations
2. Run `npm run build` - ensure build succeeds
3. Run type check: `npx tsc --noEmit`

---

## Metrics

**Before:**
- `any` type violations: 369
- Target: Fix ~200 high-priority any types

**After Batch 1:**
- Fixed: 14 any types
- Remaining: ~355

---

**Started:** January 16, 2026  
**Estimated Time:** 4-6 hours  
**Actual Time:** TBD
