/**
 * Leave Calendar View Component
 * Location: apps/hospital/components/leave/leave-calendar.tsx
 * Requirements: 6.10 - Display leave calendar view by department
 */

'use client'

import { useState } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useLeaveCalendar } from '@/lib/hooks/use-leave'
import { useDepartmentList } from '@/lib/hooks/use-department'
import {
  LEAVE_TYPE_LABELS,
  LEAVE_STATUS_LABELS,
  type LeaveCalendarEntry,
  type LeaveType,
  type LeaveStatus,
} from '@/services/leave'

// ============================================================================
// CONSTANTS
// ============================================================================

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

const STATUS_COLORS: Record<LeaveStatus, string> = {
  pending: 'bg-yellow-100 border-yellow-300 text-yellow-800',
  approved: 'bg-green-100 border-green-300 text-green-800',
  rejected: 'bg-red-100 border-red-300 text-red-800',
  cancelled: 'bg-gray-100 border-gray-300 text-gray-800',
}

const LEAVE_TYPE_COLORS: Record<LeaveType, string> = {
  casual: 'bg-blue-500',
  sick: 'bg-red-500',
  earned: 'bg-green-500',
  maternity: 'bg-pink-500',
  paternity: 'bg-purple-500',
  unpaid: 'bg-gray-500',
  compensatory: 'bg-orange-500',
}

// ============================================================================
// COMPONENT
// ============================================================================

export function LeaveCalendar() {
  const today = new Date()
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [year, setYear] = useState(today.getFullYear())
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')

  // Fetch calendar data
  const { data, error, isLoading } = useLeaveCalendar({
    month,
    year,
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
  })

  // Fetch departments for filter
  const { data: departmentsData } = useDepartmentList({ pageSize: 100, isActive: true })

  const departments = departmentsData?.data ?? []

  // Navigation handlers
  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12)
      setYear(year - 1)
    } else {
      setMonth(month - 1)
    }
  }

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1)
      setYear(year + 1)
    } else {
      setMonth(month + 1)
    }
  }

  if (isLoading) return <LeaveCalendarSkeleton />

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertCircle className="h-8 w-8 text-destructive mb-2" />
          <p className="text-sm text-muted-foreground">Failed to load leave calendar</p>
        </CardContent>
      </Card>
    )
  }

  const entries = data?.entries ?? []

  // Group entries by staff member
  const entriesByStaff = entries.reduce((acc, entry) => {
    if (!acc[entry.staffMemberId]) {
      acc[entry.staffMemberId] = {
        staffName: entry.staffName,
        employeeId: entry.employeeId,
        departmentName: entry.departmentName,
        leaves: [],
      }
    }
    acc[entry.staffMemberId].leaves.push(entry)
    return acc
  }, {} as Record<string, { staffName: string; employeeId: string; departmentName: string | null; leaves: LeaveCalendarEntry[] }>)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Leave Calendar</CardTitle>
          </div>

          {/* Month Navigation */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="font-medium min-w-[140px] text-center">
              {MONTHS[month - 1]} {year}
            </span>
            <Button variant="outline" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Department Filter */}
        <div className="flex items-center gap-4 mt-4">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-[200px]">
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

          {/* Legend */}
          <div className="flex items-center gap-4 ml-auto">
            {Object.entries(LEAVE_TYPE_LABELS).slice(0, 4).map(([type, label]) => (
              <div key={type} className="flex items-center gap-1">
                <div className={`w-3 h-3 rounded-full ${LEAVE_TYPE_COLORS[type as LeaveType]}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {Object.keys(entriesByStaff).length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No leave records for this month</p>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(entriesByStaff).map(([staffId, staffData]) => (
              <div key={staffId} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-medium">{staffData.staffName}</h4>
                    <p className="text-xs text-muted-foreground">
                      {staffData.employeeId}
                      {staffData.departmentName && ` • ${staffData.departmentName}`}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {staffData.leaves.map((leave) => (
                    <LeaveEntry key={leave.id} entry={leave} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function LeaveEntry({ entry }: { entry: LeaveCalendarEntry }) {
  return (
    <div
      className={`flex items-center justify-between p-2 rounded border ${STATUS_COLORS[entry.status]}`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`w-2 h-8 rounded ${LEAVE_TYPE_COLORS[entry.leaveType]}`}
        />
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">
              {LEAVE_TYPE_LABELS[entry.leaveType]}
            </span>
            <Badge variant="outline" className="text-xs">
              {entry.totalDays} {entry.totalDays === 1 ? 'day' : 'days'}
            </Badge>
          </div>
          <p className="text-xs">
            {formatDateDisplay(entry.fromDate)} - {formatDateDisplay(entry.toDate)}
          </p>
        </div>
      </div>
      <Badge variant="secondary" className="text-xs">
        {LEAVE_STATUS_LABELS[entry.status]}
      </Badge>
    </div>
  )
}

// ============================================================================
// HELPERS
// ============================================================================

function formatDateDisplay(date: Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
  })
}

// ============================================================================
// SKELETON
// ============================================================================

export function LeaveCalendarSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-9 w-9" />
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4">
          <Skeleton className="h-10 w-[200px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="border rounded-lg p-4">
              <Skeleton className="h-5 w-40 mb-2" />
              <Skeleton className="h-4 w-60 mb-3" />
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
