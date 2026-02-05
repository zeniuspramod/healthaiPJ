/**
 * Leave List Component
 * Location: apps/hospital/components/leave/leave-list.tsx
 * Requirements: 6.1, 6.4 - Display leave requests with filters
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
  Skeleton,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@healthai/ui'
import {
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react'
import { useLeaveList } from '@/lib/hooks/use-leave'
import { useDepartmentList } from '@/lib/hooks/use-department'
import {
  LEAVE_TYPE_LABELS,
  LEAVE_STATUS_LABELS,
  type LeaveResponse,
  type LeaveType,
  type LeaveStatus,
} from '@/services/leave'

// ============================================================================
// CONSTANTS
// ============================================================================

const STATUS_COLORS: Record<LeaveStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  pending: 'secondary',
  approved: 'default',
  rejected: 'destructive',
  cancelled: 'outline',
}

const PAGE_SIZE = 20

// ============================================================================
// COMPONENT
// ============================================================================

export function LeaveList() {
  const router = useRouter()
  const pathname = usePathname()

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState<string>('all')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')

  // Data fetching
  const { data, error, isLoading, mutate } = useLeaveList({
    page,
    pageSize: PAGE_SIZE,
    status: statusFilter === 'all' ? undefined : (statusFilter as LeaveStatus),
    leaveType: leaveTypeFilter === 'all' ? undefined : (leaveTypeFilter as LeaveType),
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
    sortBy: 'appliedAt',
    sortOrder: 'desc',
  })

  // Fetch departments for filter
  const { data: departmentsData } = useDepartmentList({ pageSize: 100, isActive: true })

  // Handlers
  const handlePageChange = (newPage: number) => setPage(newPage)
  const handleRefresh = () => mutate()
  const handleAddNew = () => router.push(`${pathname}/new`)
  const handleRowClick = (id: string) => router.push(`${pathname}/${id}`)

  const handleFilterChange = useCallback(
    (setter: (v: string) => void, value: string) => {
      setter(value)
      setPage(1)
    },
    []
  )

  // Loading state
  if (isLoading) return <LeaveListSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load leave requests</p>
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
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Leave Requests</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Apply Leave
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          {/* Department Filter */}
          <Select
            value={departmentFilter}
            onValueChange={(v) => handleFilterChange(setDepartmentFilter, v)}
          >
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

          {/* Leave Type Filter */}
          <Select
            value={leaveTypeFilter}
            onValueChange={(v) => handleFilterChange(setLeaveTypeFilter, v)}
          >
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Leave Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {Object.entries(LEAVE_TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={statusFilter}
            onValueChange={(v) => handleFilterChange(setStatusFilter, v)}
          >
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              {Object.entries(LEAVE_STATUS_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No leave requests found</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Leave Type</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead>Days</TableHead>
                  <TableHead>Applied On</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: LeaveResponse) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell>
                      {item.staffMember ? (
                        <div>
                          <div className="font-medium">
                            {item.staffMember.firstName} {item.staffMember.lastName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {item.staffMember.employeeId}
                          </div>
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {LEAVE_TYPE_LABELS[item.leaveType]}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDateDisplay(item.fromDate)}</TableCell>
                    <TableCell>{formatDateDisplay(item.toDate)}</TableCell>
                    <TableCell>{item.totalDays}</TableCell>
                    <TableCell>{formatDateDisplay(item.appliedAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Badge variant={STATUS_COLORS[item.status]}>
                          {LEAVE_STATUS_LABELS[item.status]}
                        </Badge>
                        {item.status === 'pending' && (
                          <Clock className="h-4 w-4 text-muted-foreground" />
                        )}
                        {item.status === 'approved' && (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        )}
                        {item.status === 'rejected' && (
                          <XCircle className="h-4 w-4 text-destructive" />
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * PAGE_SIZE + 1} to{' '}
                {Math.min(page * PAGE_SIZE, pagination.total)} of {pagination.total}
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

// ============================================================================
// HELPERS
// ============================================================================

function formatDateDisplay(date: Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// ============================================================================
// SKELETON
// ============================================================================

export function LeaveListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <Skeleton className="h-10 w-[180px]" />
          <Skeleton className="h-10 w-[160px]" />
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
