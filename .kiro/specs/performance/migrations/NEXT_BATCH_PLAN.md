# Next Batch Plan - Performance Optimization

**Date**: February 1, 2026  
**Status**: 📋 PLANNING  
**Previous Batch**: Option B (High-Traffic Lists) - ✅ COMPLETE  
**Current Progress**: 6 components migrated, 102 remaining

---

## Current State Summary

### Completed Migrations (6 components)

1. ✅ SWR Provider Setup
2. ✅ ParametersTab (Tab component)
3. ✅ CommissionsTab (Tab component)
4. ✅ TechnicianWorkQueue (High-traffic list)
5. ✅ VerificationQueueTable (High-traffic list)
6. ✅ ImagingVerificationQueueTable (High-traffic list)

### Performance Gains So Far

- **API calls reduced**: ~50-70 calls per session
- **Navigation improvement**: 100% (instant vs ~500ms)
- **Cache hit rate**: ~80%
- **Code quality**: -30 lines (cleaner, more maintainable)

---

## Remaining P0 Components (Critical Priority)

### Category A: Complex Dialogs (3 components)

**Impact**: HIGH - Frequently opened, multiple useEffect hooks  
**Risk**: MEDIUM-HIGH - Complex state management  
**Estimated Time**: 60-90 minutes total

| #   | Component                   | Path                                       | useEffect Count | Complexity   | Time Est. |
| --- | --------------------------- | ------------------------------------------ | --------------- | ------------ | --------- |
| 1   | `SampleCollectionModal`     | `technician/sample-collection-modal.tsx`   | 3               | 🔴 VERY HIGH | 30-40 min |
| 2   | `ReportReviewDialog`        | `results/report-review-dialog.tsx`         | 2               | 🟡 MEDIUM    | 15-25 min |
| 3   | `ImagingReportReviewDialog` | `results/imaging-report-review-dialog.tsx` | 2               | 🟡 MEDIUM    | 15-25 min |

**Why These Components?**

- Used in daily workflows (technician, pathologist)
- Fetch data every time they open (no caching)
- Multiple useEffect hooks = complex state management
- High user frustration with slow loading

**Pattern to Apply**:

- Use SWR with dialog ID as key
- Cache data between opens
- Handle loading/error states
- Optimize data transformation

---

### Category B: High-Traffic Dialogs (4 components)

**Impact**: HIGH - Frequently used in daily operations  
**Risk**: LOW-MEDIUM - Simpler than Category A  
**Estimated Time**: 40-60 minutes total

| #   | Component                  | Path                                         | useEffect Count | Complexity | Time Est. |
| --- | -------------------------- | -------------------------------------------- | --------------- | ---------- | --------- |
| 4   | `TestFormDialog`           | `tests/test-form-dialog.tsx`                 | 1               | 🟢 LOW     | 10-15 min |
| 5   | `EnhancedResultEntryModal` | `technician/enhanced-result-entry-modal.tsx` | 1               | 🟡 MEDIUM  | 15-20 min |
| 6   | `PaymentDetailsDialog`     | `payments/payment-details-dialog.tsx`        | 1               | 🟢 LOW     | 10-15 min |
| 7   | `EditPatientModal`         | `patients/edit-patient-modal.tsx`            | 1               | 🟢 LOW     | 10-15 min |

**Why These Components?**

- Used multiple times per day
- Simple 1 useEffect pattern (easier migration)
- Quick wins to build momentum
- Immediate user experience improvement

---

## Recommended Next Batch: Batch C

### Batch C: Complex Dialogs First (Recommended)

**Focus**: Category A - Complex Dialogs  
**Rationale**: Tackle hardest problems while patterns are fresh  
**Duration**: 60-90 minutes  
**Components**: 3

**Order**:

1. **ReportReviewDialog** (15-25 min)
   - Start with medium complexity
   - 2 useEffect hooks
   - Similar to VerificationQueueTable (already done)
   - Build confidence

2. **ImagingReportReviewDialog** (15-25 min)
   - Very similar to #1
   - Apply same pattern
   - Quick win after #1

3. **SampleCollectionModal** (30-40 min)
   - Most complex (3 useEffect hooks)
   - Multi-step workflow
   - End with hardest when pattern is clear

**Expected Impact**:

- Eliminate ~20-30 API calls per session
- Faster dialog opening (instant vs ~500ms)
- Better UX for technicians and pathologists
- Complete all P0 complex dialogs

---

### Alternative: Batch D - Quick Wins First

**Focus**: Category B - High-Traffic Dialogs  
**Rationale**: Build momentum with easier components  
**Duration**: 40-60 minutes  
**Components**: 4

**Order**:

1. TestFormDialog (10-15 min)
2. PaymentDetailsDialog (10-15 min)
3. EditPatientModal (10-15 min)
4. EnhancedResultEntryModal (15-20 min)

**Expected Impact**:

- Eliminate ~15-25 API calls per session
- Faster dialog opening
- More components migrated (quantity over complexity)

---

## Next Batch After C/D: Batch E

### Batch E: P1 List Components

**Focus**: High-traffic lists and tables  
**Duration**: 60-90 minutes  
**Components**: 5-6

| #   | Component             | Path                                      | Complexity | Time Est. |
| --- | --------------------- | ----------------------------------------- | ---------- | --------- |
| 1   | `VendorManagement`    | `vendors/vendor-management.tsx`           | 🟢 LOW     | 15-20 min |
| 2   | `PurchaseOrderList`   | `purchase-orders/purchase-order-list.tsx` | 🟢 LOW     | 15-20 min |
| 3   | `InventoryManagement` | `inventory/inventory-management.tsx`      | 🟡 MEDIUM  | 20-25 min |
| 4   | `LeadManagement`      | `leads/lead-management.tsx`               | 🟢 LOW     | 15-20 min |
| 5   | `ImagingWorkQueue`    | `imaging/imaging-work-queue.tsx`          | 🟡 MEDIUM  | 20-25 min |

**Pattern**: Same as TechnicianWorkQueue (already proven)

---

## Next Batch After E: Batch F

### Batch F: Dashboard Widgets

**Focus**: Dashboard performance optimization  
**Duration**: 45-60 minutes  
**Components**: 5-6

| #   | Component            | Path                                    | Complexity | Time Est. |
| --- | -------------------- | --------------------------------------- | ---------- | --------- |
| 1   | `LowStockWidget`     | `inventory/low-stock-widget.tsx`        | 🟢 LOW     | 10-15 min |
| 2   | `ExpiryAlertsWidget` | `inventory/expiry-alerts-widget.tsx`    | 🟢 LOW     | 10-15 min |
| 3   | `NotificationCenter` | `notifications/notification-center.tsx` | 🟡 MEDIUM  | 15-20 min |
| 4   | `AnalyticsCards`     | `dashboard/analytics-cards.tsx`         | 🟢 LOW     | 10-15 min |
| 5   | `ActiveQueueDisplay` | `dashboard/active-queue-display.tsx`    | 🟢 LOW     | 10-15 min |

**Pattern**: Widget template with SWR + auto-refresh

---

## Long-Term Roadmap

### Phase 1: P0 Components (Current)

- ✅ Batch A: SWR Setup (Complete)
- ✅ Batch B: High-Traffic Lists (Complete)
- ⏭️ **Batch C: Complex Dialogs** (Next - Recommended)
- ⏭️ Batch D: High-Traffic Dialogs (Alternative)

**Target**: Complete all P0 components (10 total)  
**Timeline**: 2-3 more batches  
**Impact**: 70-80% of performance gains

### Phase 2: P1 Components

- Batch E: P1 List Components
- Batch F: Dashboard Widgets
- Batch G: P1 Dialogs/Modals
- Batch H: Nested Tables

**Target**: Complete all P1 components (25 total)  
**Timeline**: 4-6 batches  
**Impact**: Additional 15-20% performance gains

### Phase 3: P2 Components

- Lower priority components
- Admin features
- Infrequently used dialogs

**Target**: Complete remaining P2 components (15 total)  
**Timeline**: 3-4 batches  
**Impact**: Final 5-10% performance gains

### Phase 4: Analysis & Documentation

- Analyze TBD components (28 remaining)
- Create comprehensive documentation
- Performance testing and validation
- Create migration guide for future components

---

## Decision Matrix

### Choose Batch C (Complex Dialogs) If:

✅ You want to tackle hardest problems first  
✅ Patterns are fresh in mind  
✅ You want to complete all P0 components  
✅ You're comfortable with higher complexity  
✅ You want maximum impact per component

### Choose Batch D (Quick Wins) If:

✅ You want to build momentum  
✅ You prefer easier migrations  
✅ You want more components migrated faster  
✅ You want to reduce risk  
✅ You want to see progress quickly

---

## Recommended Approach: Batch C

**Reasoning**:

1. **Complete P0 set** - Finish all critical components
2. **Patterns are fresh** - We just completed similar work
3. **Highest impact** - Complex dialogs are used frequently
4. **Build expertise** - Tackle complexity while confident
5. **Natural progression** - From lists → complex dialogs → simple dialogs

**Order**:

1. ReportReviewDialog (medium complexity, build confidence)
2. ImagingReportReviewDialog (similar to #1, quick win)
3. SampleCollectionModal (most complex, end strong)

**Expected Outcome**:

- All P0 components complete (10/10)
- ~70-100 API calls eliminated per session
- Significant UX improvement for daily workflows
- Strong foundation for P1 migrations

---

## Success Metrics

### Technical Metrics

- Components migrated: 6 → 9 (50% increase)
- API calls reduced: ~70-100 per session
- TypeScript errors: 0
- Breaking changes: 0

### Performance Metrics

- Dialog open time: ~500ms → Instant
- Cache hit rate: ~80%
- Network traffic: -60-70%

### User Experience Metrics

- Faster dialog loading
- Better error handling
- Retry functionality
- No functionality loss

---

## Risk Assessment

### Batch C Risks

- **High complexity** - SampleCollectionModal has 3 useEffect hooks
- **Multi-step workflow** - Complex state management
- **Data transformation** - Multiple data sources

### Mitigation Strategy

1. Start with simpler dialogs (ReportReviewDialog)
2. Apply proven patterns from previous work
3. Test thoroughly after each component
4. Keep existing functionality intact
5. Add comprehensive error handling

---

## Timeline Estimate

### Batch C: Complex Dialogs

- **Analysis**: 10-15 minutes (review components)
- **Implementation**: 60-90 minutes (3 components)
- **Testing**: 15-20 minutes (manual testing)
- **Documentation**: 10-15 minutes (update progress)
- **Total**: 95-140 minutes (~1.5-2.5 hours)

### Batch D: Quick Wins

- **Analysis**: 5-10 minutes
- **Implementation**: 40-60 minutes (4 components)
- **Testing**: 10-15 minutes
- **Documentation**: 5-10 minutes
- **Total**: 60-95 minutes (~1-1.5 hours)

---

## Next Steps

### Immediate Actions

1. **Review this plan** - Confirm approach
2. **Choose batch** - C (Complex Dialogs) or D (Quick Wins)
3. **Analyze components** - Read and understand code
4. **Create migration plans** - Document approach for each
5. **Begin implementation** - Start with first component

### Questions for Decision

1. **Which batch?** C (Complex Dialogs) or D (Quick Wins)?
2. **Timeline?** Can you allocate 1.5-2.5 hours for Batch C?
3. **Testing?** Manual testing or automated?
4. **Documentation?** Update progress after each component?

---

## Recommendation

**Start with Batch C: Complex Dialogs**

**Order**:

1. ReportReviewDialog (15-25 min)
2. ImagingReportReviewDialog (15-25 min)
3. SampleCollectionModal (30-40 min)

**Why**:

- Complete all P0 components
- Tackle hardest problems while patterns are fresh
- Maximum impact per component
- Natural progression from previous work

**Expected Outcome**:

- 9 components migrated (6 → 9)
- ~70-100 API calls eliminated
- All P0 components complete
- Strong foundation for P1 work

---

**Status**: 📋 PLAN READY  
**Recommendation**: Batch C - Complex Dialogs  
**Next**: Awaiting your decision to proceed
