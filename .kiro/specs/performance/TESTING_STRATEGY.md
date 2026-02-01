# Testing Strategy - Component Data Fetching Migration

**Date**: February 1, 2026  
**Purpose**: Ensure zero functionality breakage during performance optimization  
**Approach**: Multi-layered testing with automated and manual validation

---

## Testing Philosophy

**Core Principle**: "Trust but Verify"

Every component migration MUST pass through 4 testing layers:

1. **Unit Tests** - Component behavior
2. **Integration Tests** - API interactions
3. **Visual Regression Tests** - UI consistency
4. **Manual QA** - User workflows

**Zero Tolerance Policy**: If ANY test fails, migration is rolled back immediately.

---

## Layer 1: Unit Tests

### 1.1 Component Behavior Tests

**Purpose**: Verify component renders and behaves correctly

**Test Cases for Each Component**:

```typescript
// Example: ParametersTab.test.tsx
describe('ParametersTab', () => {
  // ✅ MUST HAVE: Rendering tests
  it('should render without crashing', () => {
    render(<ParametersTab testId="test-123" isActive={true} />)
    expect(screen.getByText(/parameters/i)).toBeInTheDocument()
  })

  // ✅ MUST HAVE: Conditional fetching test
  it('should NOT fetch data when isActive is false', () => {
    const fetchSpy = jest.spyOn(global, 'fetch')
    render(<ParametersTab testId="test-123" isActive={false} />)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  // ✅ MUST HAVE: Fetch on active test
  it('should fetch data when isActive is true', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ([{ id: '1', name: 'Param 1' }])
    })
    render(<ParametersTab testId="test-123" isActive={true} />)
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith('/api/tests/test-123/parameters'))
  })

  // ✅ MUST HAVE: Caching test
  it('should NOT refetch data when switching back to active tab', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ([{ id: '1', name: 'Param 1' }])
    })

    const { rerender } = render(<ParametersTab testId="test-123" isActive={true} />)
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1))

    // Switch to inactive
    rerender(<ParametersTab testId="test-123" isActive={false} />)

    // Switch back to active - should NOT refetch
    rerender(<ParametersTab testId="test-123" isActive={true} />)
    expect(fetchSpy).toHaveBeenCalledTimes(1) // Still 1, not 2
  })

  // ✅ MUST HAVE: Loading state test
  it('should show loading state while fetching', () => {
    jest.spyOn(global, 'fetch').mockImplementation(() => new Promise(() => {}))
    render(<ParametersTab testId="test-123" isActive={true} />)
    expect(screen.getByText(/loading/i)).toBeInTheDocument()
  })

  // ✅ MUST HAVE: Error state test
  it('should show error state on fetch failure', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('Fetch failed'))
    render(<ParametersTab testId="test-123" isActive={true} />)
    await waitFor(() => expect(screen.getByText(/error/i)).toBeInTheDocument())
  })

  // ✅ MUST HAVE: Data display test
  it('should display fetched data correctly', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ([
        { id: '1', name: 'Hemoglobin', code: 'HB' },
        { id: '2', name: 'WBC Count', code: 'WBC' }
      ])
    })
    render(<ParametersTab testId="test-123" isActive={true} />)
    await waitFor(() => {
      expect(screen.getByText('Hemoglobin')).toBeInTheDocument()
      expect(screen.getByText('WBC Count')).toBeInTheDocument()
    })
  })
})
```

**Coverage Requirements**:

- ✅ Minimum 80% code coverage
- ✅ 100% coverage for data fetching logic
- ✅ 100% coverage for conditional rendering

---

### 1.2 Hook Tests

**Purpose**: Verify custom hooks work correctly

**Test Cases for `useTabData` Hook**:

```typescript
// Example: useTabData.test.ts
describe("useTabData", () => {
  it("should NOT fetch when isActive is false", () => {
    const fetchSpy = jest.spyOn(global, "fetch");
    const { result } = renderHook(() => useTabData("/api/data", false));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
  });

  it("should fetch when isActive is true", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ data: "test" }),
    });
    const { result } = renderHook(() => useTabData("/api/data", true));
    await waitFor(() => expect(result.current.data).toEqual({ data: "test" }));
  });

  it("should cache data and not refetch", async () => {
    const fetchSpy = jest.spyOn(global, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ data: "test" }),
    });

    const { result, rerender } = renderHook(
      ({ isActive }) => useTabData("/api/data", isActive),
      { initialProps: { isActive: true } },
    );

    await waitFor(() => expect(result.current.data).toEqual({ data: "test" }));
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Deactivate and reactivate
    rerender({ isActive: false });
    rerender({ isActive: true });

    // Should still be 1 call (cached)
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
```

---

## Layer 2: Integration Tests

### 2.1 API Integration Tests

**Purpose**: Verify component works with real API responses

**Test Cases**:

```typescript
// Example: ParametersTab.integration.test.tsx
describe('ParametersTab Integration', () => {
  beforeEach(() => {
    // Use MSW (Mock Service Worker) for API mocking
    server.use(
      rest.get('/api/tests/:testId/parameters', (req, res, ctx) => {
        return res(ctx.json([
          { id: '1', name: 'Hemoglobin', code: 'HB', unit: 'g/dL' }
        ]))
      })
    )
  })

  it('should fetch and display parameters from API', async () => {
    render(<ParametersTab testId="test-123" isActive={true} />)

    await waitFor(() => {
      expect(screen.getByText('Hemoglobin')).toBeInTheDocument()
      expect(screen.getByText('HB')).toBeInTheDocument()
      expect(screen.getByText('g/dL')).toBeInTheDocument()
    })
  })

  it('should handle API errors gracefully', async () => {
    server.use(
      rest.get('/api/tests/:testId/parameters', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ error: 'Server error' }))
      })
    )

    render(<ParametersTab testId="test-123" isActive={true} />)

    await waitFor(() => {
      expect(screen.getByText(/error/i)).toBeInTheDocument()
    })
  })

  it('should handle empty response', async () => {
    server.use(
      rest.get('/api/tests/:testId/parameters', (req, res, ctx) => {
        return res(ctx.json([]))
      })
    )

    render(<ParametersTab testId="test-123" isActive={true} />)

    await waitFor(() => {
      expect(screen.getByText(/no parameters/i)).toBeInTheDocument()
    })
  })
})
```

---

### 2.2 Tab Interaction Tests

**Purpose**: Verify tab switching works correctly

**Test Cases**:

```typescript
// Example: TestFormDialog.integration.test.tsx
describe('TestFormDialog Tab Interactions', () => {
  it('should only fetch data for active tab', async () => {
    const parametersFetchSpy = jest.fn()
    server.use(
      rest.get('/api/tests/:testId/parameters', (req, res, ctx) => {
        parametersFetchSpy()
        return res(ctx.json([]))
      })
    )

    render(<TestFormDialog open={true} test={{ id: 'test-123' }} />)

    // Initially on "basic" tab - parameters should NOT be fetched
    expect(parametersFetchSpy).not.toHaveBeenCalled()

    // Click on "parameters" tab
    fireEvent.click(screen.getByRole('tab', { name: /parameters/i }))

    // Now parameters should be fetched
    await waitFor(() => expect(parametersFetchSpy).toHaveBeenCalledTimes(1))

    // Switch to another tab and back
    fireEvent.click(screen.getByRole('tab', { name: /basic/i }))
    fireEvent.click(screen.getByRole('tab', { name: /parameters/i }))

    // Should still be 1 call (cached)
    expect(parametersFetchSpy).toHaveBeenCalledTimes(1)
  })
})
```

---

## Layer 3: Visual Regression Tests

### 3.1 Screenshot Comparison

**Purpose**: Ensure UI looks identical before and after migration

**Tools**: Playwright + Percy/Chromatic

**Test Cases**:

```typescript
// Example: ParametersTab.visual.test.ts
import { test, expect } from "@playwright/test";

test.describe("ParametersTab Visual Regression", () => {
  test("should match baseline screenshot - empty state", async ({ page }) => {
    await page.goto("/tests/test-123/edit");
    await page.click("text=Parameters");
    await expect(
      page.locator('[data-testid="parameters-tab"]'),
    ).toHaveScreenshot("parameters-empty.png");
  });

  test("should match baseline screenshot - with data", async ({ page }) => {
    await page.goto("/tests/test-123/edit");
    await page.click("text=Parameters");
    await page.waitForSelector("text=Hemoglobin");
    await expect(
      page.locator('[data-testid="parameters-tab"]'),
    ).toHaveScreenshot("parameters-with-data.png");
  });

  test("should match baseline screenshot - loading state", async ({ page }) => {
    await page.route("/api/tests/*/parameters", (route) => route.abort());
    await page.goto("/tests/test-123/edit");
    await page.click("text=Parameters");
    await expect(
      page.locator('[data-testid="parameters-tab"]'),
    ).toHaveScreenshot("parameters-loading.png");
  });
});
```

**Process**:

1. Take baseline screenshots BEFORE migration
2. Migrate component
3. Take new screenshots
4. Compare pixel-by-pixel
5. Any difference > 0.1% = FAIL

---

## Layer 4: Manual QA Testing

### 4.1 User Workflow Tests

**Purpose**: Verify real-world user scenarios work correctly

**Test Scenarios**:

#### Scenario 1: Lab Technician - Test Management

```
1. Navigate to Tests page
2. Click "Add New Test"
3. Fill in basic information
4. Switch to "Parameters" tab
   ✅ Verify: Parameters tab loads
   ✅ Verify: No duplicate API calls in Network tab
5. Add a parameter
   ✅ Verify: Parameter is saved
6. Switch to "Pricing" tab
7. Switch back to "Parameters" tab
   ✅ Verify: Previously added parameter is still visible
   ✅ Verify: No refetch in Network tab (cached)
8. Close dialog
9. Reopen same test
10. Go to "Parameters" tab
    ✅ Verify: Parameters load correctly
```

#### Scenario 2: Front Desk - Patient Registration

```
1. Navigate to Front Desk
2. Click "New Appointment"
3. Search for patient
   ✅ Verify: Search works
4. Select tests
   ✅ Verify: Test list loads
5. Select time slot
   ✅ Verify: Slots load
6. Complete booking
   ✅ Verify: Booking is created
7. Check Network tab
   ✅ Verify: No duplicate API calls
```

#### Scenario 3: Technician - Work Queue

```
1. Navigate to Technician Work Queue
2. View "Collection" tab
   ✅ Verify: Queue loads
3. Switch to "Processing" tab
   ✅ Verify: Processing queue loads
   ✅ Verify: No duplicate API calls
4. Switch back to "Collection" tab
   ✅ Verify: Data is cached (no refetch)
5. Click on an order
6. Open sample collection modal
   ✅ Verify: Modal loads correctly
7. Close and reopen modal
   ✅ Verify: Data is cached
```

---

### 4.2 Performance Testing

**Purpose**: Measure actual performance improvements

**Metrics to Track**:

| Metric                 | Before   | After | Target | Pass/Fail |
| ---------------------- | -------- | ----- | ------ | --------- |
| Page Load Time         | 3-5s     | ?     | <2s    | ?         |
| API Calls (Test Form)  | 6        | ?     | 1-2    | ?         |
| API Calls (Work Queue) | 4        | ?     | 1-2    | ?         |
| Time to Interactive    | 2-3s     | ?     | <1s    | ?         |
| Network Traffic        | Baseline | ?     | -60%   | ?         |

**Tools**:

- Chrome DevTools Network tab
- Lighthouse
- React DevTools Profiler

**Process**:

1. Measure BEFORE migration (baseline)
2. Migrate component
3. Measure AFTER migration
4. Compare results
5. Must meet targets to pass

---

## Layer 5: Regression Testing

### 5.1 Automated Regression Suite

**Purpose**: Ensure existing functionality still works

**Test Suite**:

```typescript
// regression.test.ts
describe("Regression Tests - Component Migration", () => {
  describe("ParametersTab", () => {
    it("should add parameter", async () => {
      // Test existing functionality
    });

    it("should edit parameter", async () => {
      // Test existing functionality
    });

    it("should delete parameter", async () => {
      // Test existing functionality
    });

    it("should validate parameter data", async () => {
      // Test existing functionality
    });
  });

  describe("TestFormDialog", () => {
    it("should create test", async () => {
      // Test existing functionality
    });

    it("should update test", async () => {
      // Test existing functionality
    });

    it("should validate form data", async () => {
      // Test existing functionality
    });
  });
});
```

---

## Testing Checklist (Per Component)

### Before Migration

- [ ] Identify all user workflows involving component
- [ ] Document current behavior
- [ ] Take baseline screenshots
- [ ] Measure baseline performance metrics
- [ ] Write unit tests for current behavior
- [ ] Write integration tests
- [ ] Run all tests - ensure they pass

### During Migration

- [ ] Update component with new pattern
- [ ] Update tests to match new behavior
- [ ] Add new tests for conditional fetching
- [ ] Add new tests for caching
- [ ] Run unit tests - ensure they pass
- [ ] Run integration tests - ensure they pass

### After Migration

- [ ] Run visual regression tests
- [ ] Compare screenshots - ensure identical
- [ ] Measure new performance metrics
- [ ] Verify metrics meet targets
- [ ] Run manual QA scenarios
- [ ] Check Network tab for duplicate calls
- [ ] Run full regression suite
- [ ] Get QA sign-off

### Rollback Criteria

If ANY of the following occur, ROLLBACK immediately:

- ❌ Any test fails
- ❌ Visual regression > 0.1% difference
- ❌ Performance metrics don't improve
- ❌ User workflow breaks
- ❌ API calls increase instead of decrease
- ❌ New bugs introduced

---

## Testing Tools Setup

### Required Tools

1. **Vitest** (already installed)

   ```bash
   npm run test
   ```

2. **React Testing Library** (already installed)

   ```bash
   npm install -D @testing-library/react @testing-library/jest-dom
   ```

3. **MSW (Mock Service Worker)**

   ```bash
   npm install -D msw
   ```

4. **Playwright** (for E2E)

   ```bash
   npm install -D @playwright/test
   ```

5. **Percy or Chromatic** (for visual regression)
   ```bash
   npm install -D @percy/cli
   ```

---

## Test Execution Plan

### Phase 1: Setup (Day 1)

- [ ] Install testing tools
- [ ] Configure test environment
- [ ] Set up MSW for API mocking
- [ ] Set up Playwright for E2E
- [ ] Set up visual regression tool

### Phase 2: Baseline (Day 1-2)

- [ ] Write tests for existing components
- [ ] Take baseline screenshots
- [ ] Measure baseline performance
- [ ] Document current behavior

### Phase 3: Migration (Day 3-5)

- [ ] Migrate P0 components (one at a time)
- [ ] Run full test suite after each migration
- [ ] Fix any issues immediately
- [ ] Get QA sign-off before next component

### Phase 4: Validation (Day 6-7)

- [ ] Run full regression suite
- [ ] Perform manual QA on all workflows
- [ ] Measure final performance metrics
- [ ] Document improvements
- [ ] Get stakeholder sign-off

---

## Success Criteria

### Must Have (P0)

- ✅ 100% of tests pass
- ✅ 0% visual regression
- ✅ 60%+ reduction in API calls
- ✅ <2s page load time
- ✅ All user workflows work correctly
- ✅ Zero new bugs introduced

### Should Have (P1)

- ✅ 80%+ code coverage
- ✅ Performance metrics documented
- ✅ QA sign-off on all components
- ✅ Stakeholder approval

### Could Have (P2)

- ⚪ Automated performance monitoring
- ⚪ Continuous visual regression testing
- ⚪ Performance dashboard

---

## Risk Mitigation

### Risk 1: Tests Don't Catch Breaking Changes

**Mitigation**:

- Multiple test layers (unit, integration, visual, manual)
- Comprehensive test coverage (80%+)
- Real-world user scenarios in manual QA

### Risk 2: Performance Doesn't Improve

**Mitigation**:

- Measure before and after
- Have rollback plan ready
- Test on production-like data

### Risk 3: Visual Regressions

**Mitigation**:

- Automated screenshot comparison
- Manual visual review
- Pixel-perfect comparison tools

### Risk 4: User Workflows Break

**Mitigation**:

- Comprehensive manual QA
- Test all critical paths
- Get user feedback early

---

## Rollback Plan

### Immediate Rollback (< 5 minutes)

1. Revert Git commit
2. Deploy previous version
3. Verify rollback successful
4. Notify team

### Investigation

1. Analyze what went wrong
2. Fix issue in development
3. Re-run full test suite
4. Try migration again

---

**Status**: ✅ Testing Strategy Complete  
**Next**: Create component templates + Begin pilot migration
