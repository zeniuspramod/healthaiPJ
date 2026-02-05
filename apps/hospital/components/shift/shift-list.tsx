/**
 * Shift List Component
 * Location: apps/hospital/components/shift/shift-list.tsx
 * Requirements: 3.5
 */

'use client'

import { useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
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
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@healthai/ui'
import {
  Search,
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Users,
  Building2,
} from 'lucide-react'
import { useShiftList } from '@/lib/hooks/use-shift'
import { useDepartmentList } from '@/lib/hooks/use-department'
import { useDebounce } from '@/lib/hooks/use-debounce'
import { formatTimeDisplay } from '@/services/shift/shift.contract'
import type { ShiftResponse } from '@/services/shift/shift.contract'

// =============================================================================
// TYPES
// =============================================================================

interface ShiftListProps {
  initialPage?: number
  initialSearch?: string
}

// =============================================================================
// CONSTANTS
// =============================================================================

const SHIFT_TYPE_LABELS: Record<string, string> = {
  regular: 'Regular',
  rotational: 'Rotational',
  on_call: 'On Call',
}

const SHIFT_TYPE_COLORS: Record<string, 'default' | 'secondary' | 'outline'> = {
  regular: 'default',
  rotational: 'secondary',
  on_call: 'outline',
}

// =============================================================================
// COMPONENT
// =============================================================================

export function ShiftList({
  initialPage = 1,
  initialSearch = '',
}: ShiftListProps) {
  const router = useRouter()
  const pathname = usePathname()

  // State
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [shiftTypeFilter, setShiftTypeFilter] = useState<string>('all')
  const pageSize = 20

  const debouncedSearch = useDebounce(search, 300)

  // Data fetching
  const { data, error, isLoading, mutate } = useShiftList({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    isActive: statusFilter === 'all' ? undefined : statusFilter === 'active',
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
    shiftType: shiftTypeFilter === 'all' ? undefined : shiftTypeFilter,
    sortBy: 'name',
    sortOrder: 'asc',
  })

  // Fetch departments for filter
  const { data: departmentsData } = useDepartmentList({
    pageSize: 100,
    isActive: true,
  })

  // Handlers
  const updateUrl = useCallback(
    (newPage: number, newSearch: string) => {
      const params = new URLSearchParams()
      if (newPage > 1) params.set('page', String(newPage))
      if (newSearch) params.set('search', newSearch)
      router.push(
        `${pathname}${params.toString() ? `?${params.toString()}` : ''}`,
        { scroll: false }
      )
    },
    [router, pathname]
  )

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
    updateUrl(1, value)
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    updateUrl(newPage, search)
  }

  const handleRefresh = () => mutate()
  const handleAddNew = () => router.push(`${pathname}/new`)
  const handleRowClick = (id: string) => router.push(`${pathname}/${id}`)

  // Loading state
  if (isLoading) return <ShiftListSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load shifts</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const items = data?.data ?? []
  const pagination = data?.pagination ?? {
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  }
  const departments = departmentsData?.data ?? []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Shifts</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Shift
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or code..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          
          {/* Department Filter (Requirement 3.5) */}
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {departments.map((dept) => (
                <SelectItem key={dept.id} value={dept.id}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Shift Type Filter */}
          <Select value={shiftTypeFilter} onValueChange={setShiftTypeFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="regular">Regular</SelectItem>
              <SelectItem value="rotational">Rotational</SelectItem>
              <SelectItem value="on_call">On Call</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Clock className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No shifts found</p>
            <Button onClick={handleAddNew} variant="outline" size="sm" className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Add First Shift
            </Button>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Timing</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-center">Staff</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: ShiftResponse) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell className="font-mono text-sm">
                      {item.code}
                    </TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Clock className="h-3 w-3 text-muted-foreground" />
                        <span>
                          {formatTimeDisplay(item.startTime)} - {formatTimeDisplay(item.endTime)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.duration}h
                    </TableCell>
                    <TableCell>
                      <Badge variant={SHIFT_TYPE_COLORS[item.shiftType] || 'default'}>
                        {SHIFT_TYPE_LABELS[item.shiftType] || item.shiftType}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.department ? (
                        <div className="flex items-center gap-1 text-sm">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          <span>{item.department.name}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">All</span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span>{item._count?.staffShifts ?? 0}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={item.isActive ? 'default' : 'secondary'}>
                        {item.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to{' '}
                {Math.min(page * pageSize, pagination.total)} of {pagination.total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={!pagination.hasPrevious}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Page {page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={!pagination.hasNext}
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

// =============================================================================
// SKELETON
// =============================================================================

export function ShiftListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-24" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <Skeleton className="h-10 flex-1 min-w-[200px]" />
          <Skeleton className="h-10 w-[180px]" />
          <Skeleton className="h-10 w-[140px]" />
          <Skeleton className="h-10 w-[140px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
