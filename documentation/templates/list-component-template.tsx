/**
 * List/Table Component Template
 * 
 * MANDATORY: All list/table components MUST follow this structure
 * 
 * KEY REQUIREMENTS:
 * 1. MUST use SWR for data fetching
 * 2. MUST handle loading and error states
 * 3. MUST support pagination (if applicable)
 * 4. MUST use automatic caching and revalidation
 * 
 * AI AGENT RULES:
 * 1. Copy this template for all list/table components
 * 2. Use useSWR hook from 'swr'
 * 3. Use Table components from @healthai/ui
 * 4. Implement proper error handling
 */

'use client'

import useSWR from 'swr'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Pagination
} from '@healthai/ui'
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react'
import { useState } from 'react'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Data type for list items
 */
interface [ItemType] {
  id: string
  // Add other fields
}

/**
 * API response type
 */
interface [ListResponse] {
  data: [ItemType][]
  total: number
  page: number
  pageSize: number
}

/**
 * Component props interface
 */
interface [ComponentName]Props {
  // Optional props
  // [propName]?: [type]
}

// ============================================================================
// SECTION 2: FETCHER FUNCTION (Required)
// ============================================================================

/**
 * Fetcher function for SWR
 * Handles API calls and error responses
 */
const fetcher = async (url: string) => {
  const response = await fetch(url)
  
  if (!response.ok) {
    const error = new Error('Failed to fetch data')
    // Attach extra info to the error object
    ;(error as any).status = response.status
    throw error
  }
  
  return response.json()
}

// ============================================================================
// SECTION 3: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * [ComponentName] List Component
 * 
 * Purpose: [WHAT_THIS_LIST_DOES]
 * 
 * Features:
 * - Automatic caching with SWR
 * - Automatic revalidation
 * - Request deduplication
 * - Pagination support
 * - Loading and error states
 * 
 * Usage:
 * ```tsx
 * <[ComponentName] />
 * ```
 */
export function [ComponentName]({
  // Props
}: [ComponentName]Props) {
  
  // ==========================================================================
  // SECTION 4: STATE MANAGEMENT (Required)
  // ==========================================================================
  
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filters, setFilters] = useState({
    // Add filter state
  })
  
  // ==========================================================================
  // SECTION 5: DATA FETCHING WITH SWR (Required)
  // ==========================================================================
  
  /**
   * Fetch data using SWR
   * - Automatic caching
   * - Automatic revalidation
   * - Request deduplication
   */
  const { data, error, isLoading, mutate } = useSWR<[ListResponse]>(
    `/api/[endpoint]?page=${page}&pageSize=${pageSize}`,
    fetcher,
    {
      // SWR options
      revalidateOnFocus: false, // Don't refetch on window focus
      revalidateOnReconnect: false, // Don't refetch on reconnect
      dedupingInterval: 5000, // Dedupe requests within 5 seconds
      // revalidateIfStale: true, // Revalidate if data is stale
      // refreshInterval: 30000, // Auto-refresh every 30 seconds (optional)
    }
  )
  
  // ==========================================================================
  // SECTION 6: EVENT HANDLERS (Required)
  // ==========================================================================
  
  /**
   * Handle manual refresh
   */
  const handleRefresh = () => {
    mutate() // Trigger revalidation
  }
  
  /**
   * Handle page change
   */
  const handlePageChange = (newPage: number) => {
    setPage(newPage)
  }
  
  /**
   * Handle page size change
   */
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setPage(1) // Reset to first page
  }
  
  /**
   * Handle item action (edit, delete, etc.)
   */
  const handle[Action] = async (itemId: string) => {
    try {
      // Perform action
      const response = await fetch(`/api/[endpoint]/${itemId}`, {
        method: 'DELETE' // or PUT, etc.
      })
      
      if (!response.ok) {
        throw new Error('Action failed')
      }
      
      // Refresh data after action
      mutate()
      
    } catch (err) {
      console.error('Error:', err)
    }
  }
  
  // ==========================================================================
  // SECTION 7: LOADING STATE (Required)
  // ==========================================================================
  
  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="ml-2 text-muted-foreground">Loading...</span>
        </CardContent>
      </Card>
    )
  }
  
  // ==========================================================================
  // SECTION 8: ERROR STATE (Required)
  // ==========================================================================
  
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <div className="text-center">
            <p className="text-sm font-medium text-destructive">Error loading data</p>
            <p className="text-xs text-muted-foreground mt-1">
              {error.message || 'An error occurred'}
            </p>
          </div>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  // ==========================================================================
  // SECTION 9: EMPTY STATE (Optional but Recommended)
  // ==========================================================================
  
  if (!data || data.data.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <p className="text-sm text-muted-foreground">No data available</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </CardContent>
      </Card>
    )
  }
  
  // ==========================================================================
  // SECTION 10: RENDER LOGIC (Required)
  // ==========================================================================
  
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>[List Title]</CardTitle>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button size="sm">
              Add New
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Column 1</TableHead>
              <TableHead>Column 2</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.data.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{/* item.field1 */}</TableCell>
                <TableCell>{/* item.field2 */}</TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handle[Action](item.id)}
                  >
                    Action
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {/* Pagination */}
        <div className="mt-4">
          <Pagination
            currentPage={page}
            totalPages={Math.ceil(data.total / pageSize)}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50, 100]}
            total={data.total}
            itemName="items"
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SECTION 11: EXPORT (Required)
// ============================================================================

export default [ComponentName]

// ============================================================================
// LIST COMPONENT CHECKLIST
// ============================================================================
// [ ] useSWR hook used for data fetching
// [ ] Fetcher function defined
// [ ] Loading state handled
// [ ] Error state handled
// [ ] Empty state handled
// [ ] Pagination implemented (if applicable)
// [ ] Refresh functionality
// [ ] mutate() called after data changes
// [ ] Uses @healthai/ui Table components
// [ ] TypeScript strict mode
// [ ] Proper error handling

// ============================================================================
// SWR CONFIGURATION OPTIONS
// ============================================================================
/*
Common SWR options:

1. revalidateOnFocus: false
   - Don't refetch when user focuses window
   - Use for data that doesn't change frequently

2. revalidateOnReconnect: false
   - Don't refetch when user reconnects
   - Use for static data

3. dedupingInterval: 5000
   - Dedupe requests within 5 seconds
   - Prevents duplicate API calls

4. refreshInterval: 30000
   - Auto-refresh every 30 seconds
   - Use for real-time data

5. revalidateIfStale: true
   - Revalidate if data is stale
   - Default behavior

6. shouldRetryOnError: true
   - Retry on error
   - Default behavior

7. errorRetryCount: 3
   - Number of retry attempts
   - Default is unlimited
*/

// ============================================================================
// PERFORMANCE NOTES
// ============================================================================
/*
BEFORE (Inefficient):
- Fetches data on every mount
- No caching between navigations
- Multiple components = multiple API calls
- Result: 5 navigations = 5 API calls

AFTER (Optimized with SWR):
- Fetches data once, caches globally
- Reuses cache on navigation
- Multiple components share cache
- Result: 5 navigations = 1 API call (80% reduction)

EXAMPLE METRICS:
- API calls reduced: 5 → 1 (80% reduction)
- Navigation time: Instant (cached)
- Network traffic: Reduced by 80%
- Automatic revalidation on stale data
*/

// ============================================================================
// MUTATE PATTERNS
// ============================================================================
/*
1. Optimistic Update:
   mutate(
     { ...data, data: [...data.data, newItem] },
     false // Don't revalidate
   )
   // Then make API call

2. Revalidate After Action:
   await fetch('/api/endpoint', { method: 'POST' })
   mutate() // Refetch data

3. Update Specific Item:
   mutate(
     {
       ...data,
       data: data.data.map(item =>
         item.id === updatedItem.id ? updatedItem : item
       )
     },
     false
   )
*/
