# Component Data Fetching Performance - Requirements

**Feature Name**: component-data-fetching-performance  
**Date**: February 1, 2026  
**Status**: Draft  
**Priority**: HIGH

---

## 1. Overview

### 1.1 Problem Statement

The diagnostic center application suffers from significant performance degradation due to inefficient data fetching patterns in React components. Components make unnecessary API calls when they are not visible (inactive tabs), leading to:

- Slow page load times (3-5 seconds)
- Excessive API calls (10-15 per page, many duplicates)
- High server load
- Poor user experience
- Wasted network bandwidth

### 1.2 Business Impact

**Current State**:

- Users experience slow page loads
- Server resources wasted on unnecessary requests
- Poor perceived performance
- Increased infrastructure costs

**Desired State**:

- Fast page loads (1-2 seconds)
- Minimal API calls (3-5 per page, only necessary)
- Reduced server load by 60-70%
- Improved user experience
- Lower infrastructure costs

### 1.3 Scope

**In Scope**:

- Tab-based components with data fetching
- Components with `useEffect` + `fetch` patterns
- Components without caching mechanisms
- Components that fetch unconditionally

**Out of Scope**:

- Server-side rendering optimizations
- API endpoint performance
- Database query optimization
- Network infrastructure changes

---

## 2. Codebase Analysis - Actual Findings

### 2.1 SWR Library Status

**Finding**: SWR v2.3.7 is ALREADY INSTALLED but NOT being used

- ✅ Installed in `apps/diagnostic-center/package.json`
- ❌ Zero usage found (`useSWR` not found in any component)
- ❌ Components using raw `useEffect` + `fetch` pattern instead

### 2.2 Problematic Components Identified

**Components with unconditional `useEffect` + `fetch`**:

1. **`vendors/vendor-management.tsx`**
   - Fetches on mount with `useEffect(() => { fetchVendors() }, [activeFilter])`
   - No caching, refetches on every filter change

2. **`tests/parameters-tab.tsx`**
   - Fetches on mount: `useEffect(() => { if (testId) { fetchParameters() } }, [testId])`
   - **CRITICAL**: This is a TAB component but has NO `isActive` prop
   - Fetches even when tab is not visible

3. **`tests/test-form-dialog.tsx`**
   - Has 6 TABS (basic, pricing, technical, scheduling, parameters, compliance)
   - **CRITICAL ISSUE**: All `TabsContent` components are rendered simultaneously
   - `<ParametersTab testId={test?.id} />` fetches data even when "parameters" tab is not active
   - Equipment fetch on dialog open: `useEffect(() => { if (open) { fetchEquipment() } }, [open])`

4. **`technician/work-queue.tsx`**
   - Fetches on mount: `useEffect(() => { fetchQueue() }, [])`
   - Socket.IO updates trigger refetch
   - No caching between tab switches

5. **`technician/sample-collection-modal.tsx`**
   - Fetches on modal open: `useEffect(() => { if (open && orderId) { fetchOrderWithSamples() } }, [open, orderId])`
   - Multiple useEffect hooks (3 total)
   - No caching, refetches every time modal opens

6. **`results/verification-queue-table.tsx`**
   - Fetches on mount: `useEffect(() => { fetchQueue() }, [])`
   - No caching

7. **`results/report-review-dialog.tsx`**
   - Fetches on dialog open: `useEffect(() => { if (open && reportId) { fetchReportData() } }, [open, reportId])`
   - No caching, refetches every time dialog opens

8. **`referring-providers/commissions-tab.tsx`**
   - **CRITICAL**: This is a TAB component but has NO `isActive` prop
   - Fetches on mount: `useEffect(() => { fetchCommissions() }, [providerId])`
   - Fetches even when tab is not visible
   - Multiple useEffect hooks (2 total)

9. **`purchase-orders/purchase-order-list.tsx`**
   - Fetches on mount: `useEffect(() => { fetchPurchaseOrders() }, [statusFilter])`
   - No caching

10. **`providers/socket-provider.tsx`**
    - Fetches user data on mount: `useEffect(() => { fetch("/api/auth/user") }, [])`
    - No caching

### 2.3 Tab Pattern Analysis

**CONFIRMED ISSUE**: Components used as tab content do NOT receive `isActive` prop

**Example from `test-form-dialog.tsx`**:

```tsx
<Tabs defaultValue="basic" className="w-full">
  <TabsList className="grid w-full grid-cols-6">
    <TabsTrigger value="basic">Basic</TabsTrigger>
    <TabsTrigger value="parameters">Parameters</TabsTrigger>
    {/* ... other tabs */}
  </TabsList>

  {/* ALL TabsContent components are rendered at once */}
  <TabsContent value="basic" className="space-y-4">
    {/* Basic form fields */}
  </TabsContent>

  <TabsContent value="parameters" className="space-y-4">
    <ParametersTab testId={test?.id} /> {/* ❌ Fetches even when not visible */}
  </TabsContent>

  {/* ... other tabs */}
</Tabs>
```

**Problem**:

- `ParametersTab` component fetches data immediately on mount
- It has NO `isActive` prop to know if it's visible
- It fetches even when user is on "basic" tab
- No conditional rendering based on active tab

### 2.4 Performance Impact Estimate

Based on analysis:

- **10+ components** with unconditional fetching
- **2+ tab components** fetching when inactive
- **0% SWR adoption** despite library being installed
- **Estimated unnecessary API calls**: 60-70% of total calls

### 2.5 Migration Priority

**High Priority** (user-facing, high traffic):

1. `tests/test-form-dialog.tsx` - 6 tabs, complex form
2. `tests/parameters-tab.tsx` - tab component, fetches unconditionally
3. `referring-providers/commissions-tab.tsx` - tab component, fetches unconditionally
4. `technician/work-queue.tsx` - high traffic, real-time updates
5. `results/verification-queue-table.tsx` - high traffic

**Medium Priority**: 6. `technician/sample-collection-modal.tsx` - modal, frequent use 7. `results/report-review-dialog.tsx` - modal, frequent use 8. `vendors/vendor-management.tsx` - admin feature 9. `purchase-orders/purchase-order-list.tsx` - admin feature

**Low Priority**: 10. `providers/socket-provider.tsx` - global provider, one-time fetch

---

## 3. User Stories

### 3.1 As a Lab Technician

**I want** pages to load quickly when I navigate between sections  
**So that** I can efficiently process lab orders without waiting

**Acceptance Criteria**:

- Page loads complete in under 2 seconds
- Switching tabs shows content immediately (cached)
- No duplicate API calls when switching back to previously viewed tabs

### 3.2 As a System Administrator

**I want** the application to minimize unnecessary API calls  
**So that** server resources are used efficiently and costs are reduced

**Acceptance Criteria**:

- API calls reduced by at least 60%
- Only active/visible components fetch data
- Data is cached and reused when appropriate

### 3.3 As a Developer

**I want** a clear pattern for implementing data fetching in components  
**So that** I can build performant features consistently

**Acceptance Criteria**:

- Updated component template with conditional fetching pattern
- Custom hooks for common data fetching scenarios
- Documentation with examples and best practices

---

## 3. Functional Requirements

### 3.1 Conditional Data Fetching

**FR-3.1.1**: Components MUST only fetch data when they are visible/active  
**FR-3.1.2**: Tab components MUST receive an `isActive` prop from parent  
**FR-3.1.3**: Components MUST return `null` early if not active  
**FR-3.1.4**: Components MUST check `isActive` before initiating fetch

### 3.2 Data Caching

**FR-3.2.1**: Components MUST cache fetched data to avoid refetching  
**FR-3.2.2**: Components MUST track fetch status using `useRef`  
**FR-3.2.3**: Components MUST skip fetch if data already exists  
**FR-3.2.4**: Cached data MUST be reused when switching back to tabs

### 3.3 Request Deduplication

**FR-3.3.1**: Multiple instances of same component MUST share data  
**FR-3.3.2**: Simultaneous requests for same data MUST be deduplicated  
**FR-3.3.3**: Global cache MUST be used for shared data

### 3.4 Lazy Loading

**FR-3.4.1**: Tab content components SHOULD be lazy loaded  
**FR-3.4.2**: Only active tab content SHOULD be rendered  
**FR-3.4.3**: Suspense boundaries MUST be used for lazy components

---

## 4. Non-Functional Requirements

### 4.1 Performance

**NFR-4.1.1**: Page load time MUST be under 2 seconds  
**NFR-4.1.2**: API calls per page MUST be reduced by at least 60%  
**NFR-4.1.3**: Time to interactive MUST be under 1 second  
**NFR-4.1.4**: Network traffic MUST be reduced by 60-70%

### 4.2 Developer Experience

**NFR-4.2.1**: Pattern MUST be easy to understand and implement  
**NFR-4.2.2**: Custom hooks MUST abstract complexity  
**NFR-4.2.3**: Component template MUST include conditional fetching pattern  
**NFR-4.2.4**: Documentation MUST include clear examples

### 4.3 Maintainability

**NFR-4.3.1**: Solution MUST be consistent across all components  
**NFR-4.3.2**: Pattern MUST be enforceable through templates  
**NFR-4.3.3**: Code MUST be type-safe (TypeScript)  
**NFR-4.3.4**: Solution MUST not introduce breaking changes

### 4.4 Compatibility

**NFR-4.4.1**: Solution MUST work with existing components  
**NFR-4.4.2**: Migration MUST be incremental (no big bang)  
**NFR-4.4.3**: Existing functionality MUST not break  
**NFR-4.4.4**: Solution MUST work with Next.js App Router

---

## 5. Technical Requirements

### 5.1 Data Fetching Library

**TR-5.1.1**: Use SWR library for data fetching (recommended)  
**TR-5.1.2**: Configure global SWR settings for caching  
**TR-5.1.3**: Implement custom fetcher function  
**TR-5.1.4**: Configure deduplication interval (60 seconds)

### 5.2 Component Patterns

**TR-5.2.1**: Tab components MUST accept `isActive: boolean` prop  
**TR-5.2.2**: Components MUST use early return pattern: `if (!isActive) return null`  
**TR-5.2.3**: Components MUST use `useRef` for fetch tracking  
**TR-5.2.4**: Components MUST use conditional rendering for tabs

### 5.3 Custom Hooks

**TR-5.3.1**: Create `useTabData` hook for tab-aware fetching  
**TR-5.3.2**: Create `useConditionalFetch` hook for conditional fetching  
**TR-5.3.3**: Hooks MUST handle loading, error, and success states  
**TR-5.3.4**: Hooks MUST be type-safe with generics

### 5.4 Template Updates

**TR-5.4.1**: Update `component-template.tsx` with conditional fetching  
**TR-5.4.2**: Add tab-aware component example  
**TR-5.4.3**: Add SWR usage example  
**TR-5.4.4**: Add performance best practices section

---

## 6. Constraints

### 6.1 Technical Constraints

- Must use React 19.2.1
- Must use Next.js 16 App Router
- Must maintain TypeScript strict mode
- Must work with existing `@healthai/ui` components
- Must not break existing functionality

### 6.2 Business Constraints

- Implementation must be incremental (no downtime)
- Must not require database changes
- Must not require API changes
- Must be completed within 1 week

### 6.3 Resource Constraints

- No additional infrastructure required
- Minimal npm package additions (SWR only)
- No breaking changes to existing components

---

## 7. Dependencies

### 7.1 External Dependencies

- **SWR**: Data fetching library (**ALREADY INSTALLED** - v2.3.7)
  - Status: Installed but NOT being used in components
  - Purpose: Caching, deduplication, revalidation
  - Current Usage: 0% (no `useSWR` found in diagnostic-center components)

### 7.2 Internal Dependencies

- `@healthai/ui`: Shared UI components
- Component template: Must be updated
- Existing tab components: Must be migrated

### 7.3 Documentation Dependencies

- Component template documentation
- Custom hooks documentation
- Migration guide for existing components

---

## 8. Success Metrics

### 8.1 Performance Metrics

| Metric              | Current  | Target | Measurement |
| ------------------- | -------- | ------ | ----------- |
| Page Load Time      | 3-5s     | <2s    | Lighthouse  |
| API Calls per Page  | 10-15    | 3-5    | Network tab |
| Network Traffic     | Baseline | -60%   | Network tab |
| Time to Interactive | 2-3s     | <1s    | Lighthouse  |

### 8.2 Code Quality Metrics

| Metric                               | Target | Measurement    |
| ------------------------------------ | ------ | -------------- |
| Components with conditional fetching | 100%   | Code audit     |
| Components using SWR                 | 80%+   | Code audit     |
| Components with caching              | 100%   | Code audit     |
| TypeScript errors                    | 0      | `tsc --noEmit` |

### 8.3 Developer Experience Metrics

| Metric                     | Target | Measurement |
| -------------------------- | ------ | ----------- |
| Template compliance        | 100%   | Code review |
| Custom hook usage          | 80%+   | Code audit  |
| Documentation completeness | 100%   | Doc review  |

---

## 9. Risks and Mitigations

### 9.1 Technical Risks

**Risk**: SWR library adds bundle size  
**Mitigation**: SWR is small (~5KB gzipped), acceptable tradeoff for performance gains

**Risk**: Breaking existing components during migration  
**Mitigation**: Incremental migration, thorough testing, backward compatibility

**Risk**: Cache invalidation complexity  
**Mitigation**: Use SWR's built-in revalidation strategies, clear documentation

### 9.2 Implementation Risks

**Risk**: Developers not following new pattern  
**Mitigation**: Update component template, provide clear examples, code reviews

**Risk**: Incomplete migration leaving some components slow  
**Mitigation**: Audit all components, prioritize high-traffic pages, track progress

**Risk**: Over-caching leading to stale data  
**Mitigation**: Configure appropriate revalidation intervals, manual revalidation where needed

---

## 10. Out of Scope

The following are explicitly out of scope for this feature:

- Server-side rendering (SSR) optimizations
- API endpoint performance improvements
- Database query optimization
- GraphQL implementation
- Service worker caching
- CDN configuration
- Image optimization
- Code splitting beyond lazy loading
- Prefetching strategies
- Background data synchronization

---

## 11. Future Enhancements

Potential future improvements (not in current scope):

- Implement optimistic updates
- Add background revalidation
- Implement infinite scroll with SWR
- Add mutation hooks for data updates
- Implement real-time data synchronization
- Add offline support with cache persistence
- Implement prefetching for predictable navigation
- Add analytics for data fetching patterns

---

## 12. Acceptance Criteria Summary

### Must Have (P0)

- ✅ SWR library installed and configured
- ✅ Custom hooks created (`useTabData`, `useConditionalFetch`)
- ✅ Component template updated with conditional fetching
- ✅ At least 5 high-traffic components migrated
- ✅ Page load time under 2 seconds
- ✅ API calls reduced by 60%+
- ✅ Zero TypeScript errors
- ✅ Documentation complete

### Should Have (P1)

- ✅ All tab components migrated
- ✅ Migration guide created
- ✅ Performance testing completed
- ✅ Code review checklist created

### Could Have (P2)

- ⚪ All components migrated
- ⚪ Performance monitoring dashboard
- ⚪ Automated performance tests

---

## 13. Approval

**Requirements Author**: AI Agent  
**Date**: February 1, 2026  
**Status**: Awaiting User Approval

**Stakeholders**:

- Development Team: Implementation
- QA Team: Testing
- Product Team: Acceptance

---

## 14. Revision History

| Version | Date       | Author   | Changes                       |
| ------- | ---------- | -------- | ----------------------------- |
| 1.0     | 2026-02-01 | AI Agent | Initial requirements document |

---

## 15. Related Documents

- [Component Data Fetching Analysis](./component-data-fetching-analysis.md)
- [Component Template](../../documentation/templates/component-template.tsx)
- [SWR Documentation](https://swr.vercel.app/)
- [React Performance Best Practices](https://react.dev/learn/render-and-commit)

---

**Next Steps**:

1. User review and approval of requirements
2. Create design document with technical approach
3. Create tasks document with implementation plan
4. Begin implementation
