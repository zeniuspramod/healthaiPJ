/**
 * Shift Roster View Component
 * Location: apps/hospital/components/shift/shift-roster.tsx
 * Requirements: 3.5, 4.3
 * 
 * Displays shift roster by department and date range showing
 * which staff members are assigned to which shifts.
 */

'use client'

import { useState, useMemo } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Badge,
  Skeleton,
} from '@healthai/ui'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Users,
  Clock,
  Building2,
} from 'lucide-react'
import { useDepartmentList } from '@/lib/hooks/use-department'
import { useShiftCoverage } from '@/lib/hooks/use-staff-shift-assignment'
import { formatTimeDisplay } from '@/services/shift/shift.contract'
import type { ShiftCoverageSummary } from '@/services/shift/staff-shift-assignment.contract'

// =============================================================================
// TYPES
// =============================================================================

interface ShiftRosterProps {
  initialDepartmentId?: string
}

// =============================================================================
// CONSTANTS
// =============================================================================

const SHIFT_TYPE_COLORS: Record<string, 'default' | 'secondary' | 'outline'> = {
  regular: 'default',
  rotational: 'secondary',
  on_call: 'outline',
}

// =============================================================================
// HELPERS
// =============================================================================

function formatDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getWeekDates(baseDate: Date): Date[] {
  const dates: Date[] = []
  const startOfWeek = new Date(baseDate)
  const day = startOfWeek.getDay()
  const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1) // Monday start
  startOfWeek.setDate(diff)

  for (let i = 0; i < 7; i++) {
    const date = new Date(startOfWeek)
    date.setDate(startOfWeek.getDate() + i)
    dates.push(date)
  }
  return dates
}

// =============================================================================
// COMPONENT
// =============================================================================

export function ShiftRoster({ initialDepartmentId }: ShiftRosterProps) {
  const [departmentFilter, setDepartmentFilter] = useState<string>(
    initialDepartmentId || 'all'
  )
  const [currentDate, setCurrentDate] = useState(new Date())

  // Get week dates
  const weekDates = useMemo(() => getWeekDates(currentDate), [currentDate])
  const fromDate = weekDates[0]
  const toDate = weekDates[6]

  // Fetch departments
  const { data: departmentsData } = useDepartmentList({
    pageSize: 100,
    isActive: true,
  })
  const departments = departmentsData?.data ?? []

  // Fetch coverage summary
  const { data: coverageData, error, isLoading, mutate } = useShiftCoverage({
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
    date: currentDate,
  })

  const coverage = coverageData ?? []

  // Navigation handlers
  const goToPreviousWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(newDate.getDate() - 7)
    setCurrentDate(newDate)
  }

  const goToNextWeek = () => {
    const newDate = new Date(currentDate)
    newDate.setDate(newDate.getDate() + 7)
    setCurrentDate(newDate)
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  // Loading state
  if (isLoading) return <ShiftRosterSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load roster</p>
          <Button onClick={() => mutate()} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Shift Roster</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => mutate()} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filters and Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
          {/* Department Filter */}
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

          {/* Week Navigation */}
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={goToPreviousWeek}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={goToToday}>
              Today
            </Button>
            <span className="text-sm font-medium px-2">
              {formatDate(fromDate)} - {formatDate(toDate)}
            </span>
            <Button variant="outline" size="sm" onClick={goToNextWeek}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {coverage.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No shift assignments found for this period
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {coverage.map((shift) => (
              <ShiftCoverageCard key={shift.shiftId} coverage={shift} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

interface ShiftCoverageCardProps {
  coverage: ShiftCoverageSummary
}

function ShiftCoverageCard({ coverage }: ShiftCoverageCardProps) {
  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-medium">{coverage.shiftName}</h4>
            <Badge variant="outline" className="font-mono text-xs">
              {coverage.shiftCode}
            </Badge>
          </div>
          <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatTimeDisplay(coverage.startTime)} - {formatTimeDisplay(coverage.endTime)}
            </span>
            {coverage.departmentName && (
              <span className="flex items-center gap-1">
                <Building2 className="h-3 w-3" />
                {coverage.departmentName}
              </span>
            )}
          </div>
        </div>
        <Badge variant={coverage.assignedCount > 0 ? 'default' : 'secondary'}>
          <Users className="h-3 w-3 mr-1" />
          {coverage.assignedCount} assigned
        </Badge>
      </div>

      {coverage.staffMembers.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {coverage.staffMembers.map((staff) => (
            <div
              key={staff.id}
              className="flex items-center gap-2 px-3 py-1.5 bg-muted rounded-md text-sm"
            >
              <span className="font-medium">{staff.name}</span>
              <span className="text-muted-foreground text-xs">
                ({staff.employeeId})
              </span>
              <Badge variant="outline" className="text-xs">
                {staff.category}
              </Badge>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground italic">
          No staff assigned to this shift
        </p>
      )}
    </div>
  )
}

// =============================================================================
// SKELETON
// =============================================================================

export function ShiftRosterSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-9 w-9" />
        </div>
        <div className="flex items-center justify-between gap-4 mt-4">
          <Skeleton className="h-10 w-[200px]" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-16" />
            <Skeleton className="h-9 w-48" />
            <Skeleton className="h-9 w-9" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
