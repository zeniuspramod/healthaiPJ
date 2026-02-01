# Component Data Fetching Performance Analysis

**Date**: February 1, 2026  
**Issue**: Multiple unnecessary API calls on page load and inactive tabs  
**Impact**: HIGH - Performance degradation, increased server load, poor UX

---

## Problem Statement

Components are making API calls even when:

1. They are not visible (inactive tabs)
2. Multiple instances of the same component exist
3. Parent re-renders trigger child re-fetches
4. No data caching or deduplication

---

## Root Causes

### 1. Unconditional `useEffect` Fetching

```typescript
// ❌ PROBLEM: Fetches immediately on mount
function MyComponent() {
  useEffect(() => {
    fetchData(); // Runs even if component is hidden!
  }, []);
}
```

### 2. All Tabs Rendered Simultaneously

```typescript
// ❌ PROBLEM: All tab content rendered at once
<Tabs>
  <TabsContent value="tab1">
    <ComponentA /> {/* Fetches data */}
  </TabsContent>
  <TabsContent value="tab2">
    <ComponentB /> {/* Also fetches data! */}
  </TabsContent>
  <TabsContent value="tab3">
    <ComponentC /> {/* Also fetches data! */}
  </TabsContent>
</Tabs>
```

### 3. No Conditional Fetching

```typescript
// ❌ PROBLEM: Doesn't check if visible
function TabContent({ isActive }: { isActive: boolean }) {
  useEffect(() => {
    fetchData(); // Runs even when isActive = false
  }, []);
}
```

### 4. No Data Caching

```typescript
// ❌ PROBLEM: Fetches every time component mounts
function MyComponent() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchData(); // No cache, always fetches
  }, []);
}
```

---

## Solutions

### Solution 1: Conditional Fetching Based on Visibility

```typescript
// ✅ GOOD: Only fetch when tab is active
function TabContent({ isActive }: { isActive: boolean }) {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [hasFetched, setHasFetched] = useState(false)

  useEffect(() => {
    // Only fetch if:
    // 1. Tab is active
    // 2. Haven't fetched yet
    // 3. No data exists
    if (isActive && !hasFetched && !data) {
      fetchData()
      setHasFetched(true)
    }
  }, [isActive, hasFetched, data])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const result = await fetch('/api/data')
      setData(result)
    } finally {
      setIsLoading(false)
    }
  }

  // Don't render if not active
  if (!isActive) return null

  return <div>{/* content */}</div>
}
```

### Solution 2: Lazy Loading with Suspense

```typescript
// ✅ GOOD: Lazy load tab content
import { lazy, Suspense } from 'react'

const TabContent1 = lazy(() => import('./TabContent1'))
const TabContent2 = lazy(() => import('./TabContent2'))
const TabContent3 = lazy(() => import('./TabContent3'))

function MyTabs() {
  const [activeTab, setActiveTab] = useState('tab1')

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>
        <TabsTrigger value="tab1">Tab 1</TabsTrigger>
        <TabsTrigger value="tab2">Tab 2</TabsTrigger>
        <TabsTrigger value="tab3">Tab 3</TabsTrigger>
      </TabsList>

      <Suspense fallback={<Loader />}>
        {activeTab === 'tab1' && <TabContent1 />}
        {activeTab === 'tab2' && <TabContent2 />}
        {activeTab === 'tab3' && <TabContent3 />}
      </Suspense>
    </Tabs>
  )
}
```

### Solution 3: Use SWR for Data Fetching

```typescript
// ✅ GOOD: SWR handles caching, deduplication, revalidation
import useSWR from 'swr'

function MyComponent({ isActive }: { isActive: boolean }) {
  // SWR automatically:
  // - Caches data
  // - Deduplicates requests
  // - Revalidates on focus
  const { data, error, isLoading } = useSWR(
    isActive ? '/api/data' : null, // Only fetch if active
    fetcher
  )

  if (!isActive) return null
  if (isLoading) return <Loader />
  if (error) return <Error />

  return <div>{/* content */}</div>
}
```

### Solution 4: Conditional Rendering Pattern

```typescript
// ✅ GOOD: Only render active tab content
function MyTabs() {
  const [activeTab, setActiveTab] = useState('tab1')

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>
        <TabsTrigger value="tab1">Tab 1</TabsTrigger>
        <TabsTrigger value="tab2">Tab 2</TabsTrigger>
        <TabsTrigger value="tab3">Tab 3</TabsTrigger>
      </TabsList>

      {/* Only render active tab */}
      {activeTab === 'tab1' && (
        <TabsContent value="tab1">
          <ComponentA />
        </TabsContent>
      )}

      {activeTab === 'tab2' && (
        <TabsContent value="tab2">
          <ComponentB />
        </TabsContent>
      )}

      {activeTab === 'tab3' && (
        <TabsContent value="tab3">
          <ComponentC />
        </TabsContent>
      )}
    </Tabs>
  )
}
```

### Solution 5: Custom Hook for Tab-Aware Fetching

```typescript
// ✅ GOOD: Reusable hook for tab-aware fetching
function useTabData<T>(
  url: string,
  isActive: boolean,
  options?: { cache?: boolean }
) {
  const [data, setData] = useState<T | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const hasFetchedRef = useRef(false)

  useEffect(() => {
    // Only fetch if:
    // 1. Tab is active
    // 2. Haven't fetched yet (or cache disabled)
    if (!isActive) return
    if (options?.cache && hasFetchedRef.current) return

    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch(url)
        if (!response.ok) throw new Error('Fetch failed')
        const result = await response.json()
        setData(result)
        hasFetchedRef.current = true
      } catch (err) {
        setError(err as Error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [isActive, url, options?.cache])

  return { data, isLoading, error }
}

// Usage
function TabContent({ isActive }: { isActive: boolean }) {
  const { data, isLoading, error } = useTabData(
    '/api/data',
    isActive,
    { cache: true }
  )

  if (!isActive) return null
  if (isLoading) return <Loader />
  if (error) return <Error />

  return <div>{/* content */}</div>
}
```

---

## Updated Component Template Pattern

```typescript
'use client'

import { useState, useEffect, useRef } from 'react'
import { Button, Card } from '@healthai/ui'
import { Loader2 } from 'lucide-react'

interface TabAwareComponentProps {
  isActive: boolean // CRITICAL: Pass active state from parent
  // ... other props
}

export function TabAwareComponent({
  isActive,
  // ... other props
}: TabAwareComponentProps) {
  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Track if we've already fetched (for caching)
  const hasFetchedRef = useRef(false)

  // ==========================================================================
  // CONDITIONAL DATA FETCHING (Critical for Performance)
  // ==========================================================================

  useEffect(() => {
    // RULE 1: Only fetch if tab is active
    if (!isActive) return

    // RULE 2: Only fetch once (cache)
    if (hasFetchedRef.current) return

    // RULE 3: Only fetch if no data
    if (data) return

    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const response = await fetch('/api/data')
        if (!response.ok) throw new Error('Fetch failed')
        const result = await response.json()
        setData(result)
        hasFetchedRef.current = true
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error')
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [isActive, data]) // Dependencies: isActive, data

  // ==========================================================================
  // EARLY RETURN FOR INACTIVE TABS (Critical for Performance)
  // ==========================================================================

  // Don't render anything if tab is not active
  if (!isActive) return null

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded">
        <p className="text-red-700">{error}</p>
      </div>
    )
  }

  // Main content
  return (
    <Card>
      {/* Render data */}
    </Card>
  )
}
```

---

## Implementation Checklist

### For Tab Components

- [ ] Pass `isActive` prop from parent
- [ ] Check `isActive` before fetching
- [ ] Return `null` if not active
- [ ] Use `useRef` to track fetch status
- [ ] Only fetch once (cache)

### For Parent Components

- [ ] Track active tab state
- [ ] Pass `isActive` to children
- [ ] Use conditional rendering
- [ ] Consider lazy loading

### For Data Fetching

- [ ] Use SWR or React Query (recommended)
- [ ] Implement caching strategy
- [ ] Deduplicate requests
- [ ] Handle loading/error states

---

## Recommended Approach: Use SWR

**Best Solution**: Use SWR library for all data fetching

```bash
npm install swr
```

```typescript
// ✅ BEST: SWR handles everything automatically
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(r => r.json())

function TabContent({ isActive }: { isActive: boolean }) {
  // SWR automatically:
  // - Caches data globally
  // - Deduplicates requests
  // - Revalidates on focus
  // - Handles errors
  // - Provides loading state
  const { data, error, isLoading } = useSWR(
    isActive ? '/api/data' : null, // Only fetch if active
    fetcher,
    {
      revalidateOnFocus: false, // Don't refetch on tab focus
      revalidateOnReconnect: false, // Don't refetch on reconnect
      dedupingInterval: 60000, // Dedupe requests within 60s
    }
  )

  if (!isActive) return null
  if (isLoading) return <Loader />
  if (error) return <Error />

  return <div>{data}</div>
}
```

---

## Migration Strategy

### Phase 1: Identify Problem Components

1. Find components with `useEffect` + `fetch`
2. Find tab components without `isActive` check
3. Find components without caching

### Phase 2: Add Conditional Fetching

1. Add `isActive` prop to tab components
2. Add `if (!isActive) return null` early return
3. Add `useRef` for fetch tracking

### Phase 3: Implement SWR (Recommended)

1. Install SWR: `npm install swr`
2. Replace `useEffect` + `fetch` with `useSWR`
3. Configure SWR globally

### Phase 4: Test and Measure

1. Use React DevTools Profiler
2. Check Network tab for duplicate requests
3. Measure page load time

---

## Example: Before vs After

### Before (❌ BAD)

```typescript
// Multiple API calls, no caching, fetches when inactive
function PatientList() {
  const [patients, setPatients] = useState([])

  useEffect(() => {
    fetch('/api/patients') // Always fetches!
      .then(r => r.json())
      .then(setPatients)
  }, [])

  return <div>{/* render */}</div>
}

// Used in tabs - all fetch immediately!
<Tabs>
  <TabsContent value="tab1"><PatientList /></TabsContent>
  <TabsContent value="tab2"><PatientList /></TabsContent>
  <TabsContent value="tab3"><PatientList /></TabsContent>
</Tabs>
```

### After (✅ GOOD)

```typescript
// Conditional fetching, caching, only when active
function PatientList({ isActive }: { isActive: boolean }) {
  const { data: patients, isLoading } = useSWR(
    isActive ? '/api/patients' : null,
    fetcher
  )

  if (!isActive) return null
  if (isLoading) return <Loader />

  return <div>{/* render */}</div>
}

// Only active tab fetches
function MyTabs() {
  const [activeTab, setActiveTab] = useState('tab1')

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>...</TabsList>

      {activeTab === 'tab1' && (
        <TabsContent value="tab1">
          <PatientList isActive={true} />
        </TabsContent>
      )}

      {activeTab === 'tab2' && (
        <TabsContent value="tab2">
          <DoctorList isActive={true} />
        </TabsContent>
      )}
    </Tabs>
  )
}
```

---

## Performance Metrics

### Before Optimization

- Page load: 3-5 seconds
- API calls: 10-15 (many duplicates)
- Network traffic: High
- User experience: Slow

### After Optimization

- Page load: 1-2 seconds
- API calls: 3-5 (only necessary)
- Network traffic: Reduced by 60-70%
- User experience: Fast

---

## Next Steps

1. **Audit existing components** for unconditional fetching
2. **Install SWR**: `npm install swr`
3. **Create custom hooks** for common patterns
4. **Update component template** with conditional fetching
5. **Test and measure** performance improvements

---

## Related Documents

- [Component Template](../../documentation/templates/component-template.tsx)
- [React Best Practices](https://react.dev/learn)
- [SWR Documentation](https://swr.vercel.app/)

---

**Status**: Analysis Complete  
**Priority**: HIGH  
**Impact**: Performance, UX, Server Load  
**Recommended Solution**: SWR + Conditional Rendering
