/**
 * Hospital Portal - List Component Template
 *
 * PURPOSE: Data table with SWR fetching, pagination, and search
 * Client component for interactive data display
 *
 * PRINCIPLES:
 * - SWR: Automatic caching and revalidation
 * - URL State: Sync filters with URL for shareability
 * - Optimistic UI: Instant feedback on actions
 * - Accessibility: Keyboard navigation, ARIA labels
 *
 * FILE NAMING: {domain}-list.tsx
 * LOCATION: apps/hospital/components/{domain}/{domain}-list.tsx
 * MAX LINES: 250
 */

'use client'

import { useState, useCallback } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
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
  Input,
  Skeleton,
} from '@healthai/ui'
import {
  Search,
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useDebounce } from '@/lib/hooks/use-debounce'
// Import types
// import type { _Domain_ListResponse } from '@healthai/services/hospital'

// ============================================================================
// SECTION 1: TYPES
// ============================================================================

interface _Domain_ListProps {
  tenantId: string
  initialPage?: number
  initialSearch?: string
}

// ============================================================================
// SECTION 2: FETCHER
// ============================================================================

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    const error = new Error('Failed to fetch')
    throw error
  }
  return res.json()
}

// ============================================================================
// SECTION 3: COMPONENT
// ============================================================================

export function _Domain_List({
  tenantId,
  initialPage = 1,
  initialSearch = '',
}: _Domain_ListProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Local state
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const pageSize = 20

  // Debounce search for API calls
  const debouncedSearch = useDebounce(search, 300)

  // Build API URL
  const apiUrl = `/api/v1/[domain]?page=${page}&pageSize=${pageSize}${
    debouncedSearch ? `&search=${encodeURIComponent(debouncedSearch)}` : ''
  }`

  // Fetch data with SWR
  const { data, error, isLoading, mutate } = useSWR(apiUrl, fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 5000,
  })

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  /**
   * Update URL with current filters
   */
  const updateUrl = useCallback(
    (newPage: number, newSearch: string) => {
      const params = new URLSearchParams()
      if (newPage > 1) params.set('page', String(newPage))
      if (newSearch) params.set('search', newSearch)
      const query = params.toString()
      router.push(`${pathname}${query ? `?${query}` : ''}`, { scroll: false })
    },
    [router, pathname]
  )

  /**
   * Handle search input change
   */
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1) // Reset to first page on search
    updateUrl(1, value)
  }

  /**
   * Handle page change
   */
  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    updateUrl(newPage, search)
  }

  /**
   * Handle refresh
   */
  const handleRefresh = () => {
    mutate()
  }

  /**
   * Handle add new
   */
  const handleAddNew = () => {
    router.push(`${pathname}/new`)
  }

  /**
   * Handle row click
   */
  const handleRowClick = (id: string) => {
    router.push(`${pathname}/${id}`)
  }

  // ==========================================================================
  // RENDER: LOADING STATE
  // ==========================================================================

  if (isLoading) {
    return <_Domain_ListSkeleton />
  }

  // ==========================================================================
  // RENDER: ERROR STATE
  // ==========================================================================

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load data</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  // ==========================================================================
  // RENDER: MAIN CONTENT
  // ==========================================================================

  const { data: items = [], pagination } = data || {}
  const { total = 0, totalPages = 0, hasNext = false, hasPrevious = false } =
    pagination || {}

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>[Domain] List</CardTitle>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add New
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="pl-9"
          />
        </div>
      </CardHeader>

      <CardContent>
        {/* Empty State */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 space-y-4">
            <p className="text-sm text-muted-foreground">No items found</p>
          </div>
        ) : (
          <>
            {/* Table */}
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: any) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>{item.phone}</TableCell>
                    <TableCell>
                      {item.isActive ? 'Active' : 'Inactive'}
                    </TableCell>
                    <TableCell>
                      {new Date(item.createdAt).toLocaleDateString('en-IN')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to{' '}
                {Math.min(page * pageSize, total)} of {total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={!hasPrevious}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={!hasNext}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SECTION 4: SKELETON
// ============================================================================

export function _Domain_ListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
        <Skeleton className="h-10 w-full mt-4" />
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [domain] with actual domain name
[ ] Replace _Domain_ with actual domain in PascalCase
[ ] Update table columns for domain fields
[ ] Update API URL
[ ] Import actual types
[ ] Add domain-specific filters if needed
[ ] Keep file under 250 lines
*/
