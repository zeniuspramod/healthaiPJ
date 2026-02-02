/**
 * Dental React Component Template
 * 
 * MANDATORY: All dental React components MUST follow this exact structure
 * 
 * CRITICAL RULES:
 * 1. Use shared UI components from @healthai/ui package ONLY
 * 2. Use shared Pagination component (default: 10 records, always show)
 * 3. Use SWR for data fetching (reduces unnecessary API calls)
 * 4. Follow dental UI patterns from dental-ui-patterns.md
 * 5. Use dental color palette (soft blue, teal, mint green)
 * 6. Implement proper loading and error states
 * 7. Follow accessibility guidelines (WCAG 2.1 AA)
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Use @healthai/ui components ONLY
 * 3. Use SWR for data fetching (NOT useEffect)
 * 4. Never create custom UI components
 * 5. Follow dental UI patterns
 * 6. Implement pagination correctly
 * 7. Use TypeScript strict mode
 */

'use client'

import { useState, useMemo } from 'react'
// ✅ MANDATORY: Import SWR for data fetching
import useSWR from 'swr'
// ✅ MANDATORY: Import UI components from shared package
import { 
  Button, 
  Card, 
  Input, 
  Label, 
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  Badge,
  Pagination
} from '@healthai/ui'
// ✅ MANDATORY: Import icons from lucide-react
import { Loader2, CheckCircle, XCircle, Search, Plus, AlertCircle } from 'lucide-react'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface [ComponentName]Props {
  // Required props
  // [propName]: [type]
  
  // Optional props
  // [propName]?: [type]
  
  // Callback props
  // on[Action]?: (data: [type]) => void
  
  // Example:
  // tenantId: string
  // patientId?: string
  // onSelect?: (id: string) => void
  // onClose?: () => void
}

/**
 * Data interface (from API)
 */
interface [DataType] {
  id: string
  // [fieldName]: [type]
  
  // Dental-specific fields
  // toothNumber?: number
  // surfaces?: string[]
  // procedureCode?: string
  
  // Common fields
  createdAt: string
  updatedAt: string
}

/**
 * Form data interface (if form component)
 */
interface [FormName]Data {
  // [fieldName]: [type]
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * [ComponentName] Component
 * 
 * Purpose: [WHAT_THIS_COMPONENT_DOES]
 * 
 * Features:
 * - [FEATURE_1]
 * - [FEATURE_2]
 * - [FEATURE_3]
 * 
 * Dental-Specific:
 * - [DENTAL_FEATURE_1]
 * - [DENTAL_FEATURE_2]
 * 
 * Usage:
 * ```tsx
 * <[ComponentName]
 *   [prop]={value}
 *   on[Action]={handler}
 * />
 * ```
 */
export function [ComponentName]({
  // Destructure props with defaults
  // [propName],
  // [optionalProp] = [defaultValue],
  // on[Action],
}: [ComponentName]Props) {
  
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================
  
  // UI state
  const [success, setSuccess] = useState(false)
  
  // Pagination state (CRITICAL: Default 10 records)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10) // ✅ Default: 10
  
  // Search/filter state
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, any>>({})
  
  // Form state (if applicable)
  // const [formData, setFormData] = useState<[FormName]Data>({
  //   [field]: [initialValue]
  // })
  
  // ==========================================================================
  // SECTION 4: DATA FETCHING WITH SWR (Required)
  // ==========================================================================
  
  /**
   * Fetcher function for SWR
   * Handles API calls and error responses
   */
  const fetcher = async (url: string) => {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error('Failed to fetch data')
    }
    return response.json()
  }
  
  /**
   * Build API URL with query parameters
   * Memoized to prevent unnecessary re-renders
   */
  const apiUrl = useMemo(() => {
    const params = new URLSearchParams({
      page: currentPage.toString(),
      limit: pageSize.toString(),
      ...(search && { search }),
      ...filters
    })
    return `/api/v1/[RESOURCE_PATH]?${params}`
  }, [currentPage, pageSize, search, filters])
  
  /**
   * SWR hook for data fetching
   * 
   * Benefits:
   * - Automatic revalidation on focus/reconnect
   * - Request deduplication (prevents duplicate calls)
   * - Built-in caching
   * - Optimistic UI updates with mutate()
   * - Better performance than useEffect
   */
  const {
    data,
    error,
    isLoading,
    mutate
  } = useSWR<{
    data: [DataType][]
    pagination: {
      page: number
      limit: number
      total: number
      totalPages: number
    }
  }>(apiUrl, fetcher, {
    revalidateOnFocus: true,      // Revalidate when window regains focus
    revalidateOnReconnect: true,  // Revalidate when network reconnects
    dedupingInterval: 5000,       // Dedupe requests within 5 seconds
    // keepPreviousData: true,     // Keep previous data while loading new data
  })
  
  // Extract data with defaults
  const items = data?.data ?? []
  const total = data?.pagination.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  
  // ==========================================================================
  // SECTION 5: DERIVED STATE (useMemo)
  // ==========================================================================
  
  /**
   * Calculate statistics (if needed)
   * Memoized to prevent unnecessary recalculations
   */
  const stats = useMemo(() => {
    return {
      total: items.length,
      // active: items.filter(item => item.isActive).length,
      // inactive: items.filter(item => !item.isActive).length,
    }
  }, [items])
  
  // ==========================================================================
  // SECTION 6: EVENT HANDLERS (Required)
  // ==========================================================================
  
  /**
   * Handle search input change
   */
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setCurrentPage(1) // ✅ Reset to first page on search
  }
  
  /**
   * Handle page size change
   */
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize)
    setCurrentPage(1) // ✅ Reset to first page when changing page size
  }
  
  /**
   * Handle filter change
   */
  const handleFilterChange = (filterName: string, value: any) => {
    setFilters(prev => ({ ...prev, [filterName]: value }))
    setCurrentPage(1) // ✅ Reset to first page on filter change
  }
  
  /**
   * Handle row click
   */
  const handleRowClick = (id: string) => {
    // on[Action]?.(id)
  }
  
  /**
   * Handle create/update action
   */
  const handle[Action] = async ([params]) => {
    try {
      // API call
      const response = await fetch('/api/v1/[RESOURCE_PATH]', {
        method: '[METHOD]',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify([data])
      })
      
      if (!response.ok) {
        throw new Error('Operation failed')
      }
      
      // Success handling
      setSuccess(true)
      
      // ✅ CRITICAL: Use mutate() to revalidate data
      // This is more efficient than manual reload
      await mutate()
      
      // Callback
      // on[Action]?.(result)
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      console.error('[ComponentName] action error:', err)
      throw err // Re-throw to handle in UI
    }
  }
  
  // ==========================================================================
  // SECTION 7: RENDER HELPERS (Optional)
  // ==========================================================================
  
  /**
   * Format date for display
   */
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString()
  }
  
  /**
   * Get status badge variant
   */
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'active':
      case 'completed':
        return 'success'
      case 'pending':
        return 'warning'
      case 'cancelled':
        return 'error'
      default:
        return 'default'
    }
  }
  
  // ==========================================================================
  // SECTION 8: RENDER LOGIC (Required)
  // ==========================================================================
  
  return (
    <Card className="w-full">
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-3 text-muted-foreground">Loading...</span>
        </div>
      )}
      
      {/* Error State */}
      {error && !isLoading && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-red-700">
              {error instanceof Error ? error.message : 'Failed to load data'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            Retry
          </Button>
        </div>
      )}
      
      {/* Main Content */}
      {!isLoading && !error && (
        <>
          {/* Header Section */}
          <div className="flex items-center justify-between p-4 border-b">
            {/* Search */}
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search..."
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="border-0 focus-visible:ring-0"
              />
            </div>
            
            {/* Actions */}
            <Button onClick={() => {/* handle action */}}>
              <Plus className="h-4 w-4 mr-2" />
              New [Resource]
            </Button>
          </div>
          
          {/* Success Display */}
          {success && (
            <div className="flex items-center gap-2 m-4 p-4 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
              <p className="text-sm text-green-700">Operation completed successfully</p>
            </div>
          )}
          
          {/* Table */}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>[Column 1]</TableHead>
                <TableHead>[Column 2]</TableHead>
                <TableHead>[Column 3]</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                // Empty state
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    <p className="text-sm text-muted-foreground">No data found</p>
                  </TableCell>
                </TableRow>
              ) : (
                // Data rows
                items.map((item) => (
                  <TableRow 
                    key={item.id} 
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell className="font-medium">
                      {/* [item.field1] */}
                    </TableCell>
                    <TableCell>
                      {/* [item.field2] */}
                    </TableCell>
                    <TableCell>
                      {/* [item.field3] */}
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(item.status)}>
                        {/* {item.status} */}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          {/* Pagination - ALWAYS shown (even for single page) */}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            pageSizeOptions={[10, 20, 50, 100]} // ✅ Default: 10
            total={total}
            itemName="[items]" // ✅ Plural, lowercase
            onPageChange={setCurrentPage}
            onPageSizeChange={handlePageSizeChange}
            isLoading={isLoading}
          />
        </>
      )}
    </Card>
  )
}

// ============================================================================
// SECTION 9: EXPORT (Required)
// ============================================================================

export default [ComponentName]

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Type definitions complete
// [ ] Section 2: Component definition complete
// [ ] Section 3: State management implemented
// [ ] Section 4: SWR data fetching implemented
// [ ] Section 5: Derived state with useMemo
// [ ] Section 6: Event handlers implemented
// [ ] Section 7: Render helpers (if needed)
// [ ] Section 8: Render logic complete
// [ ] Section 9: Export statement
// [ ] Uses @healthai/ui components ONLY
// [ ] Uses SWR for data fetching (NOT useEffect)
// [ ] Uses shared Pagination component
// [ ] Default page size: 10 records
// [ ] Pagination always shown
// [ ] Proper error handling with retry
// [ ] Loading states
// [ ] Empty states
// [ ] Accessibility (labels, aria-*)
// [ ] Responsive design (Tailwind)
// [ ] Dental color palette used
// [ ] TypeScript strict mode
// [ ] Uses mutate() for data revalidation

// ============================================================================
// SWR BENEFITS
// ============================================================================
// ✅ Automatic revalidation on focus/reconnect
// ✅ Request deduplication (prevents duplicate API calls)
// ✅ Built-in caching (faster subsequent loads)
// ✅ Optimistic UI updates with mutate()
// ✅ Better performance than useEffect
// ✅ Simpler code (no manual loading/error state management)
// ✅ Automatic retry on error
// ✅ Stale-while-revalidate pattern

// ============================================================================
// DENTAL UI PATTERNS
// ============================================================================
// ✅ Uses soft blue primary color
// ✅ Uses teal accent color
// ✅ Uses mint green for success
// ✅ Pagination default: 10 records
// ✅ Pagination always shown
// ✅ Search resets to page 1
// ✅ Filter changes reset to page 1
// ✅ Page size changes reset to page 1
// ✅ Proper loading states
// ✅ Proper error states with retry button
// ✅ Proper empty states
// ✅ Accessible (WCAG 2.1 AA)
// ✅ Responsive design
// ✅ Uses shared UI components

// ============================================================================
// PACKAGE RULES (CRITICAL)
// ============================================================================
// ✅ import useSWR from 'swr'
// ✅ import { Button, Card, Input } from '@healthai/ui'
// ✅ import { Pagination } from '@healthai/ui'
// ✅ import { Icon } from 'lucide-react'
// ❌ import { Button } from './components/ui/button'
// ❌ import Button from './Button'
// ❌ Custom pagination component
// ❌ useEffect for data fetching
