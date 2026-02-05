/**
 * Attendance List Component
 * Location: apps/hospital/components/attendance/attendance-list.tsx
 * Requirements: 5.6 - Display attendance with date range filter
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
  Calendar,
  Clock,
  Download,
  CheckCircle,
  XCircle,
  AlertTriangle,
} from 'lucide-react'
import { useAttendanceList, exportAttendance } from '@/lib/hooks/use-attendance'
import { useDepartmentList } from '@/lib/hooks/use-department'
import { useStaffMemberList } from '@/lib/hooks/use-staff-member'
import { ATTENDANCE_STATUS_LABELS, type AttendanceResponse } from '@/services/attendance'

// ============================================================================
// TYPES
// ============================================================================

interface AttendanceListProps {
  initialPage?: number
}

// ============================================================================
// CONSTANTS
// ============================================================================

const STATUS_COLORS: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  present: 'default',
  absent: 'destructive',
  half_day: 'secondary',
  on_leave: 'outline',
  holiday: 'outline',
  week_off: 'outline',
}

const PAGE_SIZE = 20

// ============================================================================
// COMPONENT
// ============================================================================

export function AttendanceList({ initialPage = 1 }: AttendanceListProps) {
  const router = useRouter()
  const pathname = usePathname()

  // Date range state (default: current month)
  const today = new Date()
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  
  const [fromDate, setFromDate] = useState<string>(formatDateForInput(firstOfMonth))
  const [toDate, setToDate] = useState<string>(formatDateForInput(today))
  const [page, setPage] = useState(initialPage)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [staffFilter, setStaffFilter] = useState<string>('all')
  const [isExporting, setIsExporting] = useState(false)

  // Data fetching
  const { data, error, isLoading, mutate } = useAttendanceList({
    page,
    pageSize: PAGE_SIZE,
    fromDate: new Date(fromDate),
    toDate: new Date(toDate),
    status: statusFilter === 'all' ? undefined : statusFilter as 'present' | 'absent' | 'half_day' | 'on_leave' | 'holiday' | 'week_off',
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
    staffMemberId: staffFilter === 'all' ? undefined : staffFilter,
    sortBy: 'date',
    sortOrder: 'desc',
  })

  // Fetch departments and staff for filters
  const { data: departmentsData } = useDepartmentList({ pageSize: 100, isActive: true })
  const { data: staffData } = useStaffMemberList({ pageSize: 100, status: 'active' })

  // Handlers
  const handlePageChange = (newPage: number) => setPage(newPage)
  const handleRefresh = () => mutate()
  const handleAddNew = () => router.push(`${pathname}/new`)
  const handleRowClick = (id: string) => router.push(`${pathname}/${id}`)

  const handleExport = async (format: 'csv' | 'excel') => {
    setIsExporting(true)
    try {
      const blob = await exportAttendance({
        fromDate: new Date(fromDate),
        toDate: new Date(toDate),
        departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
        staffMemberId: staffFilter === 'all' ? undefined : staffFilter,
        format,
      })
      
      // Download file
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `attendance_${fromDate}_to_${toDate}.${format === 'excel' ? 'csv' : 'csv'}`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      console.error('Export failed:', err)
    } finally {
      setIsExporting(false)
    }
  }

  // Reset page when filters change
  const handleFilterChange = useCallback((setter: (v: string) => void, value: string) => {
    setter(value)
    setPage(1)
  }, [])

  // Loading state
  if (isLoading) return <AttendanceListSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load attendance records</p>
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
  const staffMembers = staffData?.data ?? []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Attendance Records</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              onClick={() => handleExport('csv')}
              variant="outline"
              size="sm"
              disabled={isExporting}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Manual Entry
            </Button>
          </div>
        </div>

        {/* Date Range Filter (Requirement 5.6) */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">From:</label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value)
                setPage(1)
              }}
              className="w-[160px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">To:</label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value)
                setPage(1)
              }}
              className="w-[160px]"
            />
          </div>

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

          {/* Staff Filter */}
          <Select
            value={staffFilter}
            onValueChange={(v) => handleFilterChange(setStaffFilter, v)}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Staff Member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Staff</SelectItem>
              {staffMembers.map((staff) => (
                <SelectItem key={staff.id} value={staff.id}>
                  {staff.fullName} ({staff.employeeId})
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
              {Object.entries(ATTENDANCE_STATUS_LABELS).map(([value, label]) => (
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
            <p className="text-sm text-muted-foreground">No attendance records found</p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Check-In</TableHead>
                  <TableHead>Check-Out</TableHead>
                  <TableHead>Hours</TableHead>
                  <TableHead>Overtime</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Approved</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: AttendanceResponse) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell className="font-medium">
                      {formatDateDisplay(item.date)}
                    </TableCell>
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
                      {item.checkInTime ? formatTimeDisplay(item.checkInTime) : '-'}
                    </TableCell>
                    <TableCell>
                      {item.checkOutTime ? formatTimeDisplay(item.checkOutTime) : '-'}
                    </TableCell>
                    <TableCell>
                      {item.workingHours ? `${item.workingHours.toFixed(1)}h` : '-'}
                    </TableCell>
                    <TableCell>
                      {item.overtimeHours && item.overtimeHours > 0 ? (
                        <Badge variant="secondary">{item.overtimeHours.toFixed(1)}h OT</Badge>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_COLORS[item.status] || 'default'}>
                        {ATTENDANCE_STATUS_LABELS[item.status] || item.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {item.isLate && (
                          <Badge variant="destructive" className="text-xs">
                            Late {item.lateByMinutes}m
                          </Badge>
                        )}
                        {item.isEarlyDeparture && (
                          <Badge variant="outline" className="text-xs">
                            Early {item.earlyByMinutes}m
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.approvedBy ? (
                        <CheckCircle className="h-4 w-4 text-green-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-muted-foreground" />
                      )}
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

function formatDateForInput(date: Date): string {
  return date.toISOString().split('T')[0]
}

function formatDateDisplay(date: Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatTimeDisplay(date: Date): string {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

// ============================================================================
// SKELETON
// ============================================================================

export function AttendanceListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-32" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="h-10 w-[180px]" />
          <Skeleton className="h-10 w-[200px]" />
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
