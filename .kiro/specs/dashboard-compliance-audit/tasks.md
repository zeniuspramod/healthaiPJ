# Dashboard Compliance Audit - Implementation Tasks

## Overview

Implementation tasks for Dashboard compliance audit and refactoring to ensure 100% compliance with Platform Standards (ADR-001: Service Layer Pattern).

**Total Estimated Effort:** 12 hours 22 minutes  
**Timeline:** 1.5 days (1 developer)

---

## Quick Wins (22 minutes total)

These tasks can be completed immediately for instant improvement:

- [x] 1. Delete unused `/api/dashboard/revenue` endpoint (5 min)
- [x] 2. Remove hardcoded Recent Activity card (2 min)
- [x] 3. Remove unnecessary polling from imaging queue (15 min)

---

## Phase 1: Service Creation (6 hours)

### Task 1: Create DashboardService

**Objective:** Create comprehensive DashboardService with all dashboard statistics methods

**Location:** `packages/services/src/diagnostic/dashboard-service.ts`

**Subtasks:**

- [x] 1.1 Create DashboardService class file
- [x] 1.2 Implement `getDashboardStats()` method (main orchestrator)
- [x] 1.3 Implement `getAppointmentStats()` method
- [x] 1.4 Implement `getLabOrderStats()` method
- [x] 1.5 Implement `getTotalPatients()` method
- [x] 1.6 Implement `getRevenue()` method
- [x] 1.7 Implement `getRevenueByDateRange()` method
- [x] 1.8 Implement `getAnalyticsMetrics()` method
- [x] 1.9 Implement `calculateAvgWaitingTime()` private method
- [x] 1.10 Implement `calculateAvgTAT()` private method
- [x] 1.11 Implement `calculateAvgSampleCollectionTime()` private method
- [x] 1.12 Implement `calculateAvgProcessingTime()` private method
- [x] 1.13 Implement `calculateAvgImagingTime()` private method
- [x] 1.14 Implement `getPendingCommission()` private method
- [x] 1.15 Implement `getDayRange()` helper method
- [x] 1.16 Add TypeScript interfaces and types
- [x] 1.17 Add JSDoc comments to all methods
- [x] 1.18 Export DashboardService from services index

**Acceptance Criteria:**

- All methods implemented with exact calculation logic from current API
- Uses ONLY fields from Prisma schema
- All calculations match current behavior exactly
- Proper error handling
- TypeScript strict mode compliance
- JSDoc documentation complete

**Estimated Effort:** 6 hours

**Reference:** See design.md "DashboardService Design Specification" section

---

## Phase 2: API Refactoring (3 hours 5 minutes)

### Task 2.1: Refactor `/api/dashboard/stats`

**Objective:** Replace raw DB queries with DashboardService

**Location:** `apps/diagnostic-center/app/api/dashboard/stats/route.ts`

**Subtasks:**

- [ ] 2.1.1 Write integration test for current behavior
- [ ] 2.1.2 Run test to verify it passes with current code
- [ ] 2.1.3 Refactor route to use `DashboardService.getDashboardStats()`
- [ ] 2.1.4 Add rate limiting with `withRateLimit`
- [ ] 2.1.5 Remove all raw DB queries
- [ ] 2.1.6 Remove business logic from route
- [ ] 2.1.7 Run integration test to verify behavior unchanged
- [ ] 2.1.8 Manual testing: verify dashboard loads correctly
- [ ] 2.1.9 Manual testing: verify all metrics display
- [ ] 2.1.10 Manual testing: verify numbers match previous values

**Acceptance Criteria:**

- Integration test passes before and after refactoring
- API response format unchanged
- All metrics display correctly
- Numbers match previous values
- No console errors
- Rate limiting applied

**Estimated Effort:** 3 hours

**Reference:** See design.md "Task 2.1: Refactor `/api/dashboard/stats`" section

---

### Task 2.2: Delete Unused `/api/dashboard/revenue` Endpoint

**Objective:** Remove dead code and unused endpoint

**Location:** `apps/diagnostic-center/app/api/dashboard/revenue/route.ts`

**Subtasks:**

- [ ] 2.2.1 Delete `apps/diagnostic-center/app/api/dashboard/revenue/route.ts`
- [ ] 2.2.2 Search for any references to `/api/dashboard/revenue`
- [ ] 2.2.3 Verify `revenue-overview-card.tsx` uses `/api/dashboard/stats`
- [ ] 2.2.4 Test dashboard to ensure revenue card still works
- [ ] 2.2.5 Verify no console errors

**Acceptance Criteria:**

- File deleted
- No references to endpoint exist
- Revenue card displays correctly
- Dashboard loads without errors

**Estimated Effort:** 5 minutes

**Reference:** See design.md "Task 2.2: Delete Unused `/api/dashboard/revenue` Endpoint" section

---

### Task 2.3: Add Rate Limiting to `/api/imaging-queue`

**Objective:** Add rate limiting to compliant API

**Location:** `apps/diagnostic-center/app/api/imaging-queue/route.ts`

**Subtasks:**

- [ ] 2.3.1 Import `withRateLimit` and `RateLimitPresets`
- [ ] 2.3.2 Wrap handler function
- [ ] 2.3.3 Export with rate limiting
- [ ] 2.3.4 Test API still works

**Acceptance Criteria:**

- Rate limiting applied
- API functions correctly
- No breaking changes

**Estimated Effort:** 30 minutes

**Reference:** See design.md "Task 2.3: Add Rate Limiting to `/api/imaging-queue`" section

---

## Phase 2.5: Remove Hardcoded Data (2 minutes)

### Task 2.5: Remove Hardcoded Recent Activity Card

**Objective:** Remove mock data from dashboard

**Location:** `apps/diagnostic-center/app/dashboard/page.tsx`

**Subtasks:**

- [ ] 2.5.1 Delete hardcoded Recent Activity card (lines 165-193)
- [ ] 2.5.2 Add TODO comment for future implementation (optional)
- [ ] 2.5.3 Test dashboard loads without errors
- [ ] 2.5.4 Verify layout still looks good

**Acceptance Criteria:**

- Hardcoded card removed
- Dashboard loads without errors
- No broken layout

**Estimated Effort:** 2 minutes

**Reference:** See design.md "Phase 2.5: Remove Hardcoded Recent Activity Card" section

---

## Phase 2.6: Performance Optimization (15 minutes)

### Task 2.6: Remove Unnecessary Polling from Imaging Queue

**Objective:** Remove redundant polling, rely on Socket.IO only

**Location:** `apps/diagnostic-center/components/dashboard/imaging-queue-display.tsx`

**Subtasks:**

- [ ] 2.6.1 Remove `setInterval(fetchImagingQueue, 30000)` line
- [ ] 2.6.2 Remove `clearInterval(interval)` from cleanup
- [ ] 2.6.3 Keep timer interval for display updates
- [ ] 2.6.4 Test imaging queue updates in real-time
- [ ] 2.6.5 Verify Socket.IO events are working
- [ ] 2.6.6 Confirm no unnecessary API calls

**Acceptance Criteria:**

- Polling interval removed
- Socket.IO events still working
- Queue updates in real-time
- No unnecessary API calls
- Timer updates still work (every minute)

**Estimated Effort:** 15 minutes

**Reference:** See design.md "Phase 2.6: Remove Unnecessary Polling from Imaging Queue" section

---

## Phase 3: Testing & Verification (2 hours)

### Task 3.1: Integration Tests

**Objective:** Ensure all refactored APIs work correctly

**Subtasks:**

- [ ] 3.1.1 Run `/api/dashboard/stats` integration test
- [ ] 3.1.2 Verify test passes
- [ ] 3.1.3 Run all dashboard-related tests
- [ ] 3.1.4 Fix any failing tests

**Acceptance Criteria:**

- All tests pass
- No new test failures
- Response formats match expectations

**Estimated Effort:** 30 minutes

---

### Task 3.2: Manual Testing

**Objective:** Verify dashboard works correctly in browser

**Subtasks:**

- [ ] 3.2.1 Dashboard page loads without errors
- [ ] 3.2.2 All metrics display correctly
- [ ] 3.2.3 Analytics cards show data
- [ ] 3.2.4 Revenue card shows data
- [ ] 3.2.5 Lab queue displays
- [ ] 3.2.6 Imaging queue displays
- [ ] 3.2.7 Scheduled appointments widget works
- [ ] 3.2.8 Numbers match previous values (spot check)
- [ ] 3.2.9 Auto-refresh works (wait 5 minutes)
- [ ] 3.2.10 No console errors
- [ ] 3.2.11 Recent Activity card is gone
- [ ] 3.2.12 Imaging queue updates without polling

**Acceptance Criteria:**

- All manual tests pass
- Behavior identical to before refactoring
- No regressions found
- Performance is acceptable

**Estimated Effort:** 1 hour

---

### Task 3.3: Performance Testing

**Objective:** Verify performance improvements

**Subtasks:**

- [ ] 3.3.1 Measure dashboard load time (<2 seconds)
- [ ] 3.3.2 Measure API response time (<500ms)
- [ ] 3.3.3 Check database query count (reduced by ~50%)
- [ ] 3.3.4 Verify no N+1 query issues
- [ ] 3.3.5 Monitor server logs for errors

**Acceptance Criteria:**

- Dashboard loads in <2 seconds
- API response time <500ms
- Database queries reduced
- No performance regressions

**Estimated Effort:** 20 minutes

---

### Task 3.4: Data Accuracy Validation

**Objective:** Ensure calculations are identical

**Subtasks:**

- [ ] 3.4.1 Compare stats before/after refactoring
- [ ] 3.4.2 Verify calculations are identical
- [ ] 3.4.3 Check edge cases (no data, partial data)
- [ ] 3.4.4 Verify revenue calculations
- [ ] 3.4.5 Verify analytics metrics (TAT, waiting time, etc.)

**Acceptance Criteria:**

- All calculations match exactly
- No data discrepancies
- Edge cases handled correctly

**Estimated Effort:** 10 minutes

---

## Phase 4: Documentation & Cleanup (1 hour)

### Task 4.1: Update Documentation

**Objective:** Document changes and new architecture

**Subtasks:**

- [ ] 4.1.1 Add DashboardService to service documentation
- [ ] 4.1.2 Update API documentation
- [ ] 4.1.3 Document calculation formulas
- [ ] 4.1.4 Add JSDoc comments where missing
- [ ] 4.1.5 Update README if needed

**Acceptance Criteria:**

- Documentation complete
- Calculation formulas documented
- Service documented

**Estimated Effort:** 30 minutes

---

### Task 4.2: Code Cleanup

**Objective:** Clean up code and remove dead code

**Subtasks:**

- [ ] 4.2.1 Remove commented code
- [ ] 4.2.2 Remove unused imports
- [ ] 4.2.3 Format code consistently
- [ ] 4.2.4 Run linter and fix issues
- [ ] 4.2.5 Update type definitions

**Acceptance Criteria:**

- No commented code
- No unused imports
- Code formatted consistently
- Linter passes

**Estimated Effort:** 20 minutes

---

### Task 4.3: Knowledge Transfer

**Objective:** Share knowledge with team

**Subtasks:**

- [ ] 4.3.1 Demo new architecture to team
- [ ] 4.3.2 Explain DashboardService design
- [ ] 4.3.3 Answer questions
- [ ] 4.3.4 Update team documentation

**Acceptance Criteria:**

- Team understands new architecture
- Questions answered
- Documentation updated

**Estimated Effort:** 10 minutes

---

## Success Criteria

### Quantitative

- [ ] Dashboard APIs refactored: 1/1 (100%)
- [ ] Unused endpoints deleted: 1/1 (100%)
- [ ] Service layer compliance: 3/3 (100%)
- [ ] Hardcoded data removed: 1/1 (100%)
- [ ] Performance optimizations: 1/1 (100%)
- [ ] Test coverage: >80%
- [ ] API response time: <500ms
- [ ] Dashboard load time: <2 seconds
- [ ] Database queries reduced: ~50%

### Qualitative

- [ ] Code is maintainable
- [ ] Calculations are testable
- [ ] Business logic is centralized
- [ ] No data accuracy issues
- [ ] Team understands new architecture
- [ ] Follows AI Agent Safety Protocol

---

## Risk Mitigation

### High-Risk Areas

- **Revenue Calculations:** Financial data must be 100% accurate
- **Analytics Metrics:** TAT and waiting time calculations are critical KPIs

### Mitigation Strategies

- Write integration tests first
- Compare before/after values
- Manual verification with sample data
- Rollback plan ready

### Rollback Plan

If issues are discovered:

1. Revert API route changes
2. Keep DashboardService (no harm)
3. Restore previous behavior
4. Investigate and fix
5. Redeploy with monitoring

---

## Notes

- Follow AI Agent Safety Protocol for all refactoring
- Test first, refactor second
- Verify calculations match exactly
- No behavior changes allowed
- Document any deviations

---

**Document Status:** Ready for Implementation  
**Created:** 2026-01-23  
**Owner:** Development Team  
**Estimated Completion:** 1.5 days
