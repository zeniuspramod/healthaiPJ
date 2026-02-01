# Batch E Migration Plan

**Date**: February 1, 2026  
**Status**: 📋 PLANNING  
**Target**: Remaining P1 High-Impact Components

---

## 🎯 Batch E Overview

After completing Batches A-D (13 components), we've eliminated 110-170 API calls per session. Batch E focuses on the remaining high-impact P1 components that will provide significant performance improvements.

### Selection Criteria

1. **High traffic** - Frequently used components
2. **Multiple useEffect hooks** - More complex migrations
3. **Clear performance impact** - Measurable improvements
4. **Medium complexity** - Not too risky, good ROI

---

## 📋 Batch E Components (6 components)

### 1. VendorFormDialog ⭐

**Path**: `apps/diagnostic-center/components/vendors/vendor-form-dialog.tsx`  
**Priority**: P1  
**Risk**: 🟢 LOW

**Current State**:

- 1 useEffect hook fetching vendor categories
- Fetches on every dialog open
- No caching

**Migration Plan**:

- Replace useEffect with useSWR
- Conditional key: `open ? '/api/vendor-categories' : null`
- Add error UI with retry

**Estimated Impact**:

- API calls: 5-10 → 1 per session (80-90% reduction)
- Dialog opening: ~300ms → Instant (cached)

**Estimated Time**: 15 minutes

---

### 2. ParameterFormDialog ⭐

**Path**: `apps/diagnostic-center/components/tests/parameter-form-dialog.tsx`  
**Priority**: P1  
**Risk**: 🟢 LOW

**Current State**:

- 1 useEffect hook fetching data types/units
- Fetches on every dialog open
- No caching

**Migration Plan**:

- Replace useEffect with useSWR
- Conditional key: `open ? '/api/parameter-metadata' : null`
- Add error UI with retry

**Estimated Impact**:

- API calls: 5-10 → 1 per session (80-90% reduction)
- Dialog opening: ~300ms → Instant (cached)

**Estimated Time**: 15 minutes

---

### 3. AddProviderDialog ⭐⭐

**Path**: `apps/diagnostic-center/components/referring-providers/add-provider-dialog.tsx`  
**Priority**: P1  
**Risk**: 🟡 MEDIUM

**Current State**:

- 2 useEffect hooks:
  1. Fetch provider types
  2. Fetch specializations
- Fetches on every dialog open
- No caching

**Migration Plan**:

- Replace 2 useEffect hooks with 2 useSWR hooks
- Conditional keys: `open ? url : null`
- Add error UI with retry

**Estimated Impact**:

- API calls: 10-20 → 2 per session (85-90% reduction)
- Dialog opening: ~400ms → Instant (cached)

**Estimated Time**: 20 minutes

---

### 4. VendorManagement ⭐⭐

**Path**: `apps/diagnostic-center/components/vendors/vendor-management.tsx`  
**Priority**: P1  
**Risk**: 🟢 LOW

**Current State**:

- 1 useEffect hook fetching vendor list
- Refetches on every mount
- No caching

**Migration Plan**:

- Replace useEffect with useSWR
- Add pagination support
- Add error UI with retry
- Update refresh logic to use mutate()

**Estimated Impact**:

- API calls: 10-15 → 2-3 per session (70-80% reduction)
- Navigation: ~500ms → Instant (cached)

**Estimated Time**: 20 minutes

---

### 5. PurchaseOrderList ⭐⭐

**Path**: `apps/diagnostic-center/components/purchase-orders/purchase-order-list.tsx`  
**Priority**: P1  
**Risk**: 🟢 LOW

**Current State**:

- 1 useEffect hook fetching purchase orders
- Refetches on every mount
- No caching

**Migration Plan**:

- Replace useEffect with useSWR
- Add pagination/filtering support
- Add error UI with retry
- Update refresh logic to use mutate()

**Estimated Impact**:

- API calls: 10-15 → 2-3 per session (70-80% reduction)
- Navigation: ~500ms → Instant (cached)

**Estimated Time**: 20 minutes

---

### 6. InventoryManagement ⭐⭐

**Path**: `apps/diagnostic-center/components/inventory/inventory-management.tsx`  
**Priority**: P1  
**Risk**: 🟢 LOW

**Current State**:

- 1 useEffect hook fetching inventory items
- Refetches on every mount
- No caching

**Migration Plan**:

- Replace useEffect with useSWR
- Add pagination/filtering support
- Add error UI with retry
- Update refresh logic to use mutate()

**Estimated Impact**:

- API calls: 10-15 → 2-3 per session (70-80% reduction)
- Navigation: ~500ms → Instant (cached)

**Estimated Time**: 20 minutes

---

## 📊 Batch E Summary

### Components by Type

- **Dialogs**: 3 components (VendorFormDialog, ParameterFormDialog, AddProviderDialog)
- **List/Management**: 3 components (VendorManagement, PurchaseOrderList, InventoryManagement)

### Risk Assessment

- **Low Risk**: 5 components (simple patterns)
- **Medium Risk**: 1 component (AddProviderDialog - 2 useEffect hooks)

### Expected Impact

- **API calls eliminated**: 50-85 per session
- **Dialog opening**: 100% faster (instant vs 300-400ms)
- **List navigation**: 100% faster (instant vs ~500ms)
- **Total time**: ~110 minutes (~2 hours)

---

## 🔄 Migration Order

### Phase 1: Simple Dialogs (50 minutes)

1. VendorFormDialog (15 min)
2. ParameterFormDialog (15 min)
3. AddProviderDialog (20 min)

### Phase 2: List Components (60 minutes)

4. VendorManagement (20 min)
5. PurchaseOrderList (20 min)
6. InventoryManagement (20 min)

---

## 📝 Migration Checklist (Per Component)

### Analysis Phase

- [ ] Read component file
- [ ] Identify all useEffect hooks
- [ ] Check for filtering/pagination logic
- [ ] Document current API calls
- [ ] Estimate performance improvement

### Implementation Phase

- [ ] Add useSWR import
- [ ] Create fetcher function(s)
- [ ] Replace useEffect with useSWR
- [ ] Use conditional keys where needed
- [ ] Add error UI with retry
- [ ] Update any refresh logic to use mutate()

### Testing Phase

- [ ] Run TypeScript diagnostics
- [ ] Test dialog/page opening
- [ ] Test error states
- [ ] Test refresh functionality
- [ ] Verify no breaking changes

### Documentation Phase

- [ ] Update component analysis doc
- [ ] Document any challenges
- [ ] Note performance improvements

---

## 🎯 Success Criteria

### Technical Metrics

- ✅ 0 TypeScript errors
- ✅ 0 breaking changes
- ✅ All functionality preserved

### Performance Metrics

- ✅ 70-90% reduction in API calls
- ✅ 100% improvement in dialog opening
- ✅ 100% improvement in list navigation

### Code Quality

- ✅ Cleaner code (less boilerplate)
- ✅ Better error handling
- ✅ Consistent patterns

---

## 🚀 After Batch E

### Total Progress

- **Components migrated**: 19 (13 + 6)
- **API calls eliminated**: 160-255 per session
- **Batches completed**: A, B, C, D, E

### Next Options

**Option 1: Batch F - Widget Components**

- LowStockWidget
- ExpiryAlertsWidget
- NotificationCenter
- Impact: Dashboard performance

**Option 2: Batch G - Remaining P1 Dialogs**

- GRNDialog
- InventoryFormDialog
- StockMovementDialog
- Impact: Admin workflow performance

**Option 3: Batch H - Nested Tables**

- LabResultsTable
- LabOrdersTable
- AppointmentsTable
- Impact: Patient detail page performance

**Option 4: Performance Testing & Documentation**

- Measure actual improvements
- Create migration guide
- Document best practices

---

## 📚 Reference Documents

- **Master List**: `.kiro/specs/performance/MASTER_COMPONENT_LIST.md`
- **Progress Summary**: `.kiro/specs/performance/migrations/PROGRESS_SUMMARY.md`
- **Previous Batches**:
  - Batch A: SWR Setup
  - Batch B: High-Traffic Lists
  - Batch C: Complex Dialogs
  - Batch D: Quick Wins

---

## 🎉 Expected Outcomes

After Batch E completion:

### Performance

- **Total API calls eliminated**: 160-255 per session
- **Dialogs**: All high-traffic dialogs cached
- **Lists**: All major lists cached
- **User experience**: Significantly faster

### Code Quality

- **19 components** using modern data fetching
- **Consistent patterns** across codebase
- **Better error handling** everywhere

### Business Impact

- **Faster workflows** for lab staff
- **Better UX** for all users
- **Lower server load** (60-70% reduction)

---

**Status**: 📋 READY FOR IMPLEMENTATION  
**Estimated Time**: ~2 hours  
**Risk Level**: 🟢 LOW (mostly simple patterns)  
**Expected Impact**: 🚀 HIGH (50-85 API calls eliminated)
