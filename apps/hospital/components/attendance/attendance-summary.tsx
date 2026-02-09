/**
 * Attendance Summary Component
 * Location: apps/hospital/components/attendance/attendance-summary.tsx
 * Requirements: 5.6 - Display attendance summary by staff member and date range
 */

'use client'

import { useState } from 'react'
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
  RefreshCw,
  AlertCircle,
  BarChart3,
  Clock,
  AlertTriangle,
  TrendingUp,
} from 'lucide-react'
import { useAttendanceSummary } from '@/lib/hooks/use-attendance'
import { useDepartmentList } from '@/lib/hooks/use-department'
import type { AttendanceSummaryResponse } from '@/services/attendance'

// ============================================================================
// TYPES
// ============================================================================

interface AttendanceSummaryProps {
  defaultFromDate?: Date
  defaultToDate?: Date
}

// ============================================================================
// CONSTANTS
// ============================================================================

const ATTENDANCE_THRESHOLDS = {
  EXCELLENT: 95,
  GOOD: 85,
  AVERAGE: 75,
}

// ============================================================================
// COMPONENT
// ============================================================================

export function AttendanceSummary({
  defaultFromDate,
  defaultToDate,
}: AttendanceSummaryProps) {
  // Default to current month
  const today = new Date()
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)

  const [fromDate, setFromDate] = useState<string>(
    formatDateForInput(defaultFromDate || firstOfMonth)
  )
  const [toDate, setToDate] = useState<string>(
    formatDateForInput(defaultToDate || today)
  )
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')

  // Data fetching
  const { data, error, isLoading, mutate } = useAttendanceSummary({
    fromDate: new Date(fromDate),
    toDate: new Date(toDate),
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
  })

  const { data: departmentsData } = useDepartmentList({
    pageSize: 100,
    isActive: true,
  })

  const handleRefresh = () => mutate()

  // Loading state
  if (isLoading) return <AttendanceSummarySkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load summary</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const summaries = data ?? []
  const departments = departmentsData?.data ?? []

  // Calculate totals
  const totals = calculateTotals(summaries)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Attendance Summary</CardTitle>
          </div>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">From:</label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-[160px]"
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium">To:</label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-[160px]"
            />
          </div>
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
        </div>
      </CardHeader>

      <CardContent>
        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatCard
            title="Total Staff"
            value={summaries.length}
            icon={<BarChart3 className="h-4 w-4" />}
          />
          <StatCard
            title="Avg Attendance"
            value={`${totals.avgAttendance.toFixed(1)}%`}
            icon={<TrendingUp className="h-4 w-4" />}
            variant={getAttendanceVariant(totals.avgAttendance)}
          />
          <StatCard
            title="Total Hours"
            value={`${totals.totalHours.toFixed(0)}h`}
            icon={<Clock className="h-4 w-4" />}
          />
          <StatCard
            title="Late Arrivals"
            value={totals.totalLateDays}
            icon={<AlertTriangle className="h-4 w-4" />}
            variant={totals.totalLateDays > 0 ? 'warning' : 'default'}
          />
        </div>

        {summaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No data for selected period</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-center">Present</TableHead>
                <TableHead className="text-center">Absent</TableHead>
                <TableHead className="text-center">Leave</TableHead>
                <TableHead className="text-center">Late</TableHead>
                <TableHead className="text-right">Hours</TableHead>
                <TableHead className="text-right">Overtime</TableHead>
                <TableHead className="text-right">Attendance %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summaries.map((summary) => (
                <TableRow key={summary.staffMemberId}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{summary.staffName}</div>
                      <div className="text-xs text-muted-foreground">
                        {summary.employeeId}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{summary.departmentName || '-'}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant="default">{summary.presentDays}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {summary.absentDays > 0 ? (
                      <Badge variant="destructive">{summary.absentDays}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {summary.leaveDays > 0 ? (
                      <Badge variant="outline">{summary.leaveDays}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {summary.lateDays > 0 ? (
                      <Badge variant="secondary">{summary.lateDays}</Badge>
                    ) : (
                      <span className="text-muted-foreground">0</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {summary.totalWorkingHours.toFixed(1)}h
                  </TableCell>
                  <TableCell className="text-right">
                    {summary.totalOvertimeHours > 0 ? (
                      <span className="text-green-600">
                        +{summary.totalOvertimeHours.toFixed(1)}h
                      </span>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={getAttendanceBadgeVariant(summary.attendancePercentage)}>
                      {summary.attendancePercentage.toFixed(1)}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger'
}

function StatCard({ title, value, icon, variant = 'default' }: StatCardProps) {
  const variantStyles = {
    default: 'bg-muted/50',
    success: 'bg-green-50 border-green-200',
    warning: 'bg-yellow-50 border-yellow-200',
    danger: 'bg-red-50 border-red-200',
  }

  return (
    <div className={`p-4 rounded-lg border ${variantStyles[variant]}`}>
      <div className="flex items-center gap-2 text-muted-foreground mb-1">
        {icon}
        <span className="text-xs font-medium">{title}</span>
      </div>
      <div className="text-2xl font-bold">{value}</div>
    </div>
  )
}

// ============================================================================
// HELPERS
// ============================================================================

function formatDateForInput(date: Date): string {
  return date.toISOString().split('T')[0]
}

function calculateTotals(summaries: AttendanceSummaryResponse[]) {
  if (summaries.length === 0) {
    return { avgAttendance: 0, totalHours: 0, totalLateDays: 0 }
  }

  const totalAttendance = summaries.reduce((sum, s) => sum + s.attendancePercentage, 0)
  const totalHours = summaries.reduce((sum, s) => sum + s.totalWorkingHours, 0)
  const totalLateDays = summaries.reduce((sum, s) => sum + s.lateDays, 0)

  return {
    avgAttendance: totalAttendance / summaries.length,
    totalHours,
    totalLateDays,
  }
}

function getAttendanceVariant(percentage: number): 'success' | 'warning' | 'danger' | 'default' {
  if (percentage >= ATTENDANCE_THRESHOLDS.EXCELLENT) return 'success'
  if (percentage >= ATTENDANCE_THRESHOLDS.GOOD) return 'default'
  if (percentage >= ATTENDANCE_THRESHOLDS.AVERAGE) return 'warning'
  return 'danger'
}

function getAttendanceBadgeVariant(percentage: number): 'default' | 'secondary' | 'destructive' {
  if (percentage >= ATTENDANCE_THRESHOLDS.GOOD) return 'default'
  if (percentage >= ATTENDANCE_THRESHOLDS.AVERAGE) return 'secondary'
  return 'destructive'
}

// ============================================================================
// SKELETON
// ============================================================================

export function AttendanceSummarySkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-9 w-9" />
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="h-10 w-[200px]" />
          <Skeleton className="h-10 w-[180px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
