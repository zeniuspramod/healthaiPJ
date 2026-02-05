/**
 * Attendance Detail Page
 * Location: apps/hospital/app/dashboard/settings/attendance/[id]/page.tsx
 * Requirements: 5.7, 5.8 - View and edit attendance records
 */

'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Button,
  Badge,
  Skeleton,
} from '@healthai/ui'
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Edit,
} from 'lucide-react'
import { useAttendance, useAttendanceApproval } from '@/lib/hooks/use-attendance'
import { ATTENDANCE_STATUS_LABELS } from '@/services/attendance'

// ============================================================================
// TYPES
// ============================================================================

interface PageProps {
  params: Promise<{ id: string }>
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

// ============================================================================
// COMPONENT
// ============================================================================

export default function AttendanceDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const router = useRouter()
  const { data: attendance, error, isLoading, mutate } = useAttendance(id)
  const { trigger: approveAttendance, isMutating } = useAttendanceApproval()

  const handleBack = () => router.push('/dashboard/settings/attendance')
  const handleEdit = () => router.push(`/dashboard/settings/attendance/${id}/edit`)

  const handleApprove = async (approved: boolean) => {
    try {
      await approveAttendance({
        method: 'POST',
        body: { attendanceId: id, approved },
      })
      mutate()
    } catch (err) {
      console.error('Approval failed:', err)
    }
  }

  if (isLoading) return <AttendanceDetailSkeleton />

  if (error || !attendance) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-muted-foreground">Failed to load attendance record</p>
          <Button onClick={handleBack} variant="outline" className="mt-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to List
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Attendance Details</h1>
            <p className="text-muted-foreground">
              {formatDateDisplay(attendance.date)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!attendance.approvedBy && (
            <>
              <Button
                variant="outline"
                onClick={() => handleApprove(false)}
                disabled={isMutating}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject
              </Button>
              <Button onClick={() => handleApprove(true)} disabled={isMutating}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve
              </Button>
            </>
          )}
          <Button variant="outline" onClick={handleEdit}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Details Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              {attendance.staffMember
                ? `${attendance.staffMember.firstName} ${attendance.staffMember.lastName}`
                : 'Unknown Staff'}
            </CardTitle>
            <Badge variant={STATUS_COLORS[attendance.status] || 'default'}>
              {ATTENDANCE_STATUS_LABELS[attendance.status] || attendance.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Staff Info */}
          {attendance.staffMember && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <InfoItem
                label="Employee ID"
                value={attendance.staffMember.employeeId}
              />
              <InfoItem
                label="Designation"
                value={attendance.staffMember.designation}
              />
            </div>
          )}

          {/* Time Info */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoItem
              label="Date"
              value={formatDateDisplay(attendance.date)}
              icon={<Calendar className="h-4 w-4" />}
            />
            <InfoItem
              label="Check-In"
              value={
                attendance.checkInTime
                  ? formatTimeDisplay(attendance.checkInTime)
                  : '-'
              }
              icon={<Clock className="h-4 w-4" />}
            />
            <InfoItem
              label="Check-Out"
              value={
                attendance.checkOutTime
                  ? formatTimeDisplay(attendance.checkOutTime)
                  : '-'
              }
              icon={<Clock className="h-4 w-4" />}
            />
            <InfoItem
              label="Working Hours"
              value={
                attendance.workingHours
                  ? `${attendance.workingHours.toFixed(1)} hours`
                  : '-'
              }
            />
          </div>

          {/* Overtime & Flags */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <InfoItem
              label="Overtime"
              value={
                attendance.overtimeHours && attendance.overtimeHours > 0
                  ? `${attendance.overtimeHours.toFixed(1)} hours`
                  : 'None'
              }
            />
            <InfoItem
              label="Late Arrival"
              value={
                attendance.isLate
                  ? `Yes (${attendance.lateByMinutes} mins)`
                  : 'No'
              }
              variant={attendance.isLate ? 'warning' : 'default'}
            />
            <InfoItem
              label="Early Departure"
              value={
                attendance.isEarlyDeparture
                  ? `Yes (${attendance.earlyByMinutes} mins)`
                  : 'No'
              }
              variant={attendance.isEarlyDeparture ? 'warning' : 'default'}
            />
            <InfoItem
              label="Approved"
              value={attendance.approvedBy ? 'Yes' : 'Pending'}
              variant={attendance.approvedBy ? 'success' : 'default'}
            />
          </div>

          {/* Remarks */}
          {attendance.remarks && (
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-1">
                Remarks
              </h3>
              <p className="text-sm">{attendance.remarks}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

interface InfoItemProps {
  label: string
  value: string
  icon?: React.ReactNode
  variant?: 'default' | 'success' | 'warning'
}

function InfoItem({ label, value, icon, variant = 'default' }: InfoItemProps) {
  const variantStyles = {
    default: '',
    success: 'text-green-600',
    warning: 'text-yellow-600',
  }

  return (
    <div>
      <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
        {icon}
        {label}
      </p>
      <p className={`text-sm font-medium ${variantStyles[variant]}`}>{value}</p>
    </div>
  )
}

function AttendanceDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </div>
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <Skeleton className="h-4 w-20 mb-1" />
                <Skeleton className="h-5 w-24" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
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

function formatTimeDisplay(date: Date): string {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}
