# Phase 3 Implementation Plan: Code Quality

**Date:** January 16, 2026  
**Phase:** Phase 3 - Code Quality Improvements  
**Duration:** 2-3 weeks  
**Status:** Ready for Implementation

---

## Overview

This document provides a detailed, actionable implementation plan for Phase 3 code quality improvements. Each task is designed to be atomic, testable, and safe to implement.

---

## Week 1: Type Safety Foundation

### Day 1: Socket Types - Part 1

#### Task 3.1.1: Define Socket Event Types
**File:** `lib/socket/socket-types.ts`  
**Estimated Time:** 2 hours

**Current State:**
```typescript
export interface SocketEventData {
    result: any
    // ... more any types
}
```

**Target State:**
```typescript
// Define specific event data types
export interface AppointmentCreatedData {
    appointmentId: string
    patientName: string
    scheduledTime: string
    testNames: string[]
}

export interface ResultVerifiedData {
    resultId: string
    reportNumber: string
    verifiedBy: string
    verifiedAt: string
}

// Union type for all events
export type SocketEventData = 
    | AppointmentCreatedData
    | ResultVerifiedData
    | // ... other event types
```

**Steps:**
1. Review all socket events in socket-events.ts
2. Define interface for each event type
3. Create discriminated union
4. Update socket-types.ts
5. Run type check

**Verification:**
- [ ] `npm run build` succeeds
- [ ] No `any` types in socket-types.ts
- [ ] All event types documented

---

#### Task 3.1.2: Update Socket Event Emitters
**File:** `lib/socket/socket-events.ts`  
**Estimated Time:** 3 hours

**Current State:**
```typescript
export const emitAppointmentCreated = (io: any, data: any) => {
    io.emit('appointment:created', data)
}
```

**Target State:**
```typescript
import { Server } from 'socket.io'
import { AppointmentCreatedData } from './socket-types'

export const emitAppointmentCreated = (
    io: Server, 
    data: AppointmentCreatedData
) => {
    io.emit('appointment:created', data)
}
```

**Steps:**
1. Import proper Socket.IO types
2. Update each emitter function signature
3. Use specific event data types
4. Remove all `any` types
5. Test socket events

**Verification:**
- [ ] All emitter functions typed
- [ ] No `any` types in socket-events.ts
- [ ] Real-time features work correctly

---

### Day 2: Socket Types - Part 2

#### Task 3.1.3: Update Socket Hook
**File:** `lib/use-socket.ts`  
**Estimated Time:** 2 hours

**Current State:**
```typescript
const useSocket = (event: string, callback: (data: any) => void) => {
    // ...
}
```

**Target State:**
```typescript
type SocketEventMap = {
    'appointment:created': AppointmentCreatedData
    'result:verified': ResultVerifiedData
    // ... all events
}

const useSocket = <E extends keyof SocketEventMap>(
    event: E,
    callback: (data: SocketEventMap[E]) => void
) => {
    // ...
}
```

**Steps:**
1. Define SocketEventMap type
2. Make hook generic over event names
3. Type callback parameter correctly
4. Update all usages
5. Test hook functionality

**Verification:**
- [ ] Hook is type-safe
- [ ] Autocomplete works for events
- [ ] All components using hook still work

---

#### Task 3.1.4: Update Socket Event Listeners
**File:** `lib/socket/use-socket-events.ts`  
**Estimated Time:** 2 hours

**Current State:**
```typescript
export const useVerificationUpdates = (
    onNew: (data: any) => void,
    onVerified: (data: any) => void,
    onCritical: (data: any) => void
) => {
    // ...
}
```

**Target State:**
```typescript
export const useVerificationUpdates = (
    onNew: (data: ResultPendingData) => void,
    onVerified: (data: ResultVerifiedData) => void,
    onCritical: (data: CriticalValueData) => void
) => {
    // ...
}
```

**Steps:**
1. Type each callback parameter
2. Update hook implementations
3. Update component usages
4. Test real-time updates

**Verification:**
- [ ] All callbacks typed correctly
- [ ] Components compile without errors
- [ ] Real-time updates work

---

### Day 3: Component Props - Forms

#### Task 3.1.5: Type Form Dialog Components (Batch 1)
**Files:** 
- `components/appointments/cancel-appointment-dialog.tsx`
- `components/appointments/reschedule-appointment-dialog.tsx`
- `components/dashboard/check-in-dialog.tsx`
- `components/dashboard/payment-dialog.tsx`

**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
interface Props {
    appointment: any
    onSuccess: () => void
}

// After
interface Appointment {
    id: string
    patientName: string
    scheduledTime: string
    status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled'
}

interface Props {
    appointment: Appointment
    onSuccess: () => void
}
```

**Steps:**
1. Define data interfaces
2. Update component props
3. Update prop usage in component
4. Test component functionality

**Verification:**
- [ ] All props typed
- [ ] No `any` in component files
- [ ] Components work correctly

---

### Day 4: Component Props - Data Tables

#### Task 3.1.6: Type Data Table Components (Batch 1)
**Files:**
- `components/campaigns/campaign-list.tsx`
- `components/leads/lead-management.tsx`
- `components/inventory/inventory-management.tsx`

**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
const columns: any[] = [...]

// After
interface Campaign {
    id: string
    name: string
    status: 'draft' | 'active' | 'paused' | 'completed'
    targetAudience: string
    sentCount: number
    openRate: number
}

const columns: ColumnDef<Campaign>[] = [...]
```

**Steps:**
1. Define row data interfaces
2. Type column definitions
3. Type table data
4. Test table functionality

**Verification:**
- [ ] Table columns typed
- [ ] Row data typed
- [ ] Tables render correctly

---

### Day 5: Component Props - Dashboard

#### Task 3.1.7: Type Dashboard Components
**Files:**
- `components/dashboard/dashboard-context.tsx`
- `components/dashboard/active-queue-display.tsx`
- `components/dashboard/imaging-queue-display.tsx`

**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
interface DashboardContextValue {
    user: any
    tenantName: string
}

// After
interface User {
    id: string
    firstName: string
    lastName: string
    email: string
    role: 'admin' | 'doctor' | 'technician' | 'front_desk'
    tenantId: string
    tenantName: string
}

interface DashboardContextValue {
    user: User | null
    tenantName: string
    isLoading: boolean
}
```

**Steps:**
1. Define User interface
2. Update context types
3. Update component types
4. Test dashboard

**Verification:**
- [ ] Context typed correctly
- [ ] Components use typed context
- [ ] Dashboard works

---

## Week 2: API Types & Event Handlers

### Day 1: API Response Types

#### Task 3.2.1: Define API Response Types
**File:** `lib/types/api.ts` (new file)  
**Estimated Time:** 3 hours

**Create:**
```typescript
// API Response wrapper
export interface ApiResponse<T> {
    data: T
    error?: string
    message?: string
}

// Specific response types
export interface AppointmentResponse {
    id: string
    patientId: string
    patientName: string
    scheduledTime: string
    status: string
    tests: TestInfo[]
}

export interface TestInfo {
    id: string
    name: string
    price: number
}

// ... more response types
```

**Steps:**
1. Review all API routes
2. Define response interfaces
3. Create api.ts types file
4. Export all types

**Verification:**
- [ ] All API responses typed
- [ ] Types exported correctly
- [ ] No `any` in api.ts

---

#### Task 3.2.2: Type SWR Fetchers
**Files:** Multiple components using SWR  
**Estimated Time:** 3 hours

**Pattern:**
```typescript
// Before
const { data, error } = useSWR('/api/appointments', fetcher)

// After
const { data, error } = useSWR<AppointmentResponse[]>(
    '/api/appointments',
    fetcher
)
```

**Steps:**
1. Add type parameter to useSWR
2. Update all SWR usages
3. Test data fetching

**Verification:**
- [ ] All SWR hooks typed
- [ ] Data access is type-safe
- [ ] API calls work

---

### Day 2: API Route Handlers

#### Task 3.2.3: Type API Route Handlers (Batch 1)
**Files:** API routes with `any` types  
**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
export async function POST(request: Request) {
    const body: any = await request.json()
    // ...
}

// After
interface CreateAppointmentRequest {
    patientId: string
    testIds: string[]
    scheduledTime: string
}

export async function POST(request: Request) {
    const body: CreateAppointmentRequest = await request.json()
    // Validate body
    // ...
}
```

**Steps:**
1. Define request body types
2. Type route handlers
3. Add validation
4. Test API routes

**Verification:**
- [ ] Request bodies typed
- [ ] Validation added
- [ ] API routes work

---

### Day 3: Continue API Types

#### Task 3.2.4: Type API Route Handlers (Batch 2)
**Files:** Remaining API routes  
**Estimated Time:** 4 hours

Continue pattern from Task 3.2.3 for remaining routes.

---

### Day 4: Event Handlers - Forms

#### Task 3.2.5: Type Form Submission Handlers
**Files:** Components with form handlers  
**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
const handleSubmit = async (data: any) => {
    // ...
}

// After
interface FormData {
    name: string
    email: string
    role: string
}

const handleSubmit = async (data: FormData) => {
    // ...
}
```

**Steps:**
1. Define form data interfaces
2. Type submit handlers
3. Update form components
4. Test form submissions

**Verification:**
- [ ] Form handlers typed
- [ ] Form validation works
- [ ] Submissions work

---

### Day 5: Event Handlers - UI

#### Task 3.2.6: Type UI Event Handlers
**Files:** Components with click/change handlers  
**Estimated Time:** 4 hours

**Pattern:**
```typescript
// Before
const handleClick = (event: any) => {
    // ...
}

// After
const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    // ...
}

// Or if event not used
const handleClick = () => {
    // ...
}
```

**Steps:**
1. Type event parameters
2. Remove unused event params
3. Test UI interactions

**Verification:**
- [ ] Event handlers typed
- [ ] UI interactions work
- [ ] No `any` in handlers

---

## Week 3: Cleanup & Polish

### Day 1: Remaining Type Issues

#### Task 3.3.1: Fix Miscellaneous `any` Types
**Files:** Any remaining files with `any`  
**Estimated Time:** 4 hours

**Steps:**
1. Run lint to find remaining `any`
2. Fix each case
3. Verify types

**Verification:**
- [ ] <50 `any` types remaining (excluding tests)
- [ ] All production code typed
- [ ] Build succeeds

---

### Day 2: Unused Code - Automated

#### Task 3.3.2: Remove Unused Imports
**Files:** All files  
**Estimated Time:** 2 hours

**Steps:**
1. Use IDE "Organize Imports" on each file
2. Run lint to verify
3. Commit changes

**Verification:**
- [ ] No unused import violations
- [ ] Build succeeds
- [ ] Tests pass

---

#### Task 3.3.3: Remove Unused Variables (Safe Cases)
**Files:** Files with obvious unused variables  
**Estimated Time:** 2 hours

**Steps:**
1. Remove clearly unused variables
2. Test affected files
3. Commit changes

**Verification:**
- [ ] Unused variable count reduced
- [ ] No functionality broken
- [ ] Tests pass

---

### Day 3: Unused Code - Manual Review

#### Task 3.3.4: Review Remaining Unused Variables
**Files:** Files with potentially used variables  
**Estimated Time:** 4 hours

**Steps:**
1. Review each unused variable
2. Determine if truly unused
3. Remove or prefix with `_`
4. Test thoroughly

**Verification:**
- [ ] All unused variables addressed
- [ ] No false positives removed
- [ ] Tests pass

---

### Day 4: Console Statements - Debug

#### Task 3.3.5: Remove Debug Console Logs
**Files:** Files with console.log  
**Estimated Time:** 3 hours

**Steps:**
1. Find all console.log statements
2. Remove debug logs
3. Keep strategic logging
4. Test logging

**Verification:**
- [ ] Debug logs removed
- [ ] Critical logs kept
- [ ] No console.log violations

---

#### Task 3.3.6: Clean Up Component Logging
**Files:** Component files with console  
**Estimated Time:** 2 hours

**Steps:**
1. Remove component debug logs
2. Add user-facing messages instead
3. Test components

**Verification:**
- [ ] Component logs cleaned
- [ ] User feedback improved
- [ ] Components work

---

### Day 5: Console Statements - Errors

#### Task 3.3.7: Improve Error Handling
**Files:** Files with console.error  
**Estimated Time:** 4 hours

**Steps:**
1. Review each console.error
2. Add proper error handling
3. Add user-friendly messages
4. Test error scenarios

**Verification:**
- [ ] Error handling improved
- [ ] User messages added
- [ ] Errors handled gracefully

---

## Week 4: Final Cleanup & Verification

### Day 1: TODO Comments

#### Task 3.4.1: Resolve TODO Comments
**Files:** Files with TODO comments  
**Estimated Time:** 4 hours

**Steps:**
1. Review each TODO
2. Implement or create issue
3. Remove comment
4. Test changes

**Verification:**
- [ ] All TODOs resolved
- [ ] Issues created for future work
- [ ] No TODO violations

---

### Day 2: Final Verification

#### Task 3.4.2: Run Full Verification
**Estimated Time:** 4 hours

**Steps:**
1. Run `npm run build`
2. Run `npm run lint`
3. Run `npm run test`
4. Manual testing of key features
5. Document results

**Verification:**
- [ ] Build succeeds
- [ ] Lint passes (or <50 warnings)
- [ ] All tests pass
- [ ] Manual testing complete

---

#### Task 3.4.3: Create Completion Report
**File:** `phase-3-completion-report.md`  
**Estimated Time:** 2 hours

**Include:**
- Summary of changes
- Before/after metrics
- Files changed
- Testing results
- Lessons learned

**Verification:**
- [ ] Report created
- [ ] Metrics documented
- [ ] README updated

---

## Safety Guidelines

### Before Each Task
1. Create a new branch
2. Read the current code
3. Understand the functionality
4. Plan the changes

### During Each Task
1. Make small, incremental changes
2. Test after each change
3. Commit working code frequently
4. Don't mix different types of changes

### After Each Task
1. Run type check: `npm run build`
2. Run lint: `npm run lint`
3. Run tests: `npm run test`
4. Manual test affected features
5. Commit with descriptive message

### Daily Checkpoints
- Review all changes made
- Ensure tests pass
- Verify no regressions
- Push to remote branch

---

## Rollback Plan

### If Issues Arise
1. **Minor Issue:** Fix immediately
2. **Major Issue:** Revert last commit
3. **Critical Issue:** Revert entire task

### Git Commands
```bash
# Revert last commit
git revert HEAD

# Revert specific commit
git revert <commit-hash>

# Reset to previous state (use carefully)
git reset --hard HEAD~1
```

---

## Success Metrics

### Code Quality Metrics
| Metric | Before | Target | Measurement |
|--------|--------|--------|-------------|
| `any` types (prod) | 300 | <50 | ESLint count |
| Unused vars | 254 | 0 | ESLint count |
| Console logs | 80 | 0 | ESLint count |
| Console errors | 40 | <20 | ESLint count |
| TODO comments | 14 | 0 | ESLint count |
| Type coverage | ~60% | >90% | Manual estimate |

### Quality Gates
- [ ] Build succeeds with no errors
- [ ] Lint warnings <50 (from 782)
- [ ] All tests pass
- [ ] No regressions in functionality
- [ ] Code review approved

---

## Resources

### TypeScript Resources
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [TypeScript Deep Dive](https://basarat.gitbook.io/typescript/)
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)

### Tools
- VS Code: "Organize Imports" command
- ESLint: `--fix` flag for auto-fixes
- TypeScript: `tsc --noEmit` for type checking

### Team Communication
- Daily standup: Share progress
- Blockers: Escalate immediately
- Questions: Ask in team chat

---

## Next Steps

1. **Review this plan** with team
2. **Get approval** to proceed
3. **Start Week 1, Day 1** - Socket Types
4. **Track progress** daily
5. **Adjust timeline** as needed

---

**Plan Created:** January 16, 2026  
**Estimated Duration:** 2-3 weeks  
**Ready to Start:** Yes ✅
