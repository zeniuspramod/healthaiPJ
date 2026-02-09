/**
 * Attendance Form Component (Manual Entry)
 * Location: apps/hospital/components/attendance/attendance-form.tsx
 * Requirements: 5.7 - Allow manual attendance entry by authorized staff
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle, Calendar } from 'lucide-react'
import { useStaffMemberList } from '@/lib/hooks/use-staff-member'
import {
  createAttendanceRequestSchema,
  ATTENDANCE_STATUS_LABELS,
  type CreateAttendanceRequest,
  type AttendanceStatus,
} from '@/services/attendance'

// ============================================================================
// TYPES
// ============================================================================

interface AttendanceFormProps {
  mode: 'create' | 'edit'
  initialData?: Partial<FormData>
  id?: string
  onSuccess?: () => void
  onCancel?: () => void
}

interface FormData {
  staffMemberId: string
  date: string
  checkInTime: string
  checkOutTime: string
  status: AttendanceStatus
  remarks: string
}

// ============================================================================
// CONSTANTS
// ============================================================================

const STATUS_OPTIONS = Object.entries(ATTENDANCE_STATUS_LABELS) as [AttendanceStatus, string][]

// ============================================================================
// COMPONENT
// ============================================================================

export function AttendanceForm({
  mode,
  initialData,
  id,
  onSuccess,
  onCancel,
}: AttendanceFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Fetch staff members for dropdown
  const { data: staffData, isLoading: staffLoading } = useStaffMemberList({
    pageSize: 100,
    status: 'active',
  })

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    defaultValues: {
      staffMemberId: initialData?.staffMemberId || '',
      date: initialData?.date || formatDateForInput(new Date()),
      checkInTime: initialData?.checkInTime || '',
      checkOutTime: initialData?.checkOutTime || '',
      status: initialData?.status || 'present',
      remarks: initialData?.remarks || '',
    },
  })

  const selectedStatus = watch('status')
  const staffMembers = staffData?.data ?? []

  const onSubmit = async (formData: FormData) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      // Build request payload
      const payload = buildPayload(formData)

      const url = mode === 'create' ? '/api/v1/attendance' : `/api/v1/attendance/${id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to save attendance')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        router.push('/dashboard/settings/attendance')
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'An error occurred')
    }
  }

  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    } else {
      router.back()
    }
  }

  // Show time inputs only for present/half_day status
  const showTimeInputs = selectedStatus === 'present' || selectedStatus === 'half_day'

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <CardTitle>
            {mode === 'create' ? 'Manual Attendance Entry' : 'Edit Attendance'}
          </CardTitle>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {/* Error Alert */}
          {submitError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{submitError}</p>
            </div>
          )}

          {/* Success Alert */}
          {submitSuccess && (
            <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-700">Attendance saved successfully!</p>
            </div>
          )}

          {/* Staff Member Selection */}
          <div className="space-y-2">
            <Label htmlFor="staffMemberId">
              Staff Member <span className="text-destructive">*</span>
            </Label>
            <Select
              value={watch('staffMemberId')}
              onValueChange={(value) => setValue('staffMemberId', value)}
              disabled={isSubmitting || staffLoading || mode === 'edit'}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select staff member" />
              </SelectTrigger>
              <SelectContent>
                {staffMembers.map((staff) => (
                  <SelectItem key={staff.id} value={staff.id}>
                    {staff.fullName} ({staff.employeeId})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.staffMemberId && (
              <p className="text-sm text-destructive">{errors.staffMemberId.message}</p>
            )}
          </div>

          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="date">
              Date <span className="text-destructive">*</span>
            </Label>
            <Input
              id="date"
              type="date"
              {...register('date')}
              disabled={isSubmitting || mode === 'edit'}
              max={formatDateForInput(new Date())}
            />
            {errors.date && (
              <p className="text-sm text-destructive">{errors.date.message}</p>
            )}
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label htmlFor="status">
              Status <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedStatus}
              onValueChange={(value) => setValue('status', value as AttendanceStatus)}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Time Inputs (conditional) */}
          {showTimeInputs && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="checkInTime">Check-In Time</Label>
                <Input
                  id="checkInTime"
                  type="time"
                  {...register('checkInTime')}
                  disabled={isSubmitting}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="checkOutTime">Check-Out Time</Label>
                <Input
                  id="checkOutTime"
                  type="time"
                  {...register('checkOutTime')}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}

          {/* Remarks */}
          <div className="space-y-2">
            <Label htmlFor="remarks">Remarks</Label>
            <Textarea
              id="remarks"
              {...register('remarks')}
              placeholder="Add any notes or comments..."
              disabled={isSubmitting}
              rows={3}
            />
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === 'create' ? 'Create Entry' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

// ============================================================================
// HELPERS
// ============================================================================

function formatDateForInput(date: Date): string {
  return date.toISOString().split('T')[0]
}

function buildPayload(formData: FormData): CreateAttendanceRequest {
  const date = new Date(formData.date)
  
  let checkInTime: Date | undefined
  let checkOutTime: Date | undefined

  if (formData.checkInTime) {
    const [hours, minutes] = formData.checkInTime.split(':').map(Number)
    checkInTime = new Date(date)
    checkInTime.setHours(hours, minutes, 0, 0)
  }

  if (formData.checkOutTime) {
    const [hours, minutes] = formData.checkOutTime.split(':').map(Number)
    checkOutTime = new Date(date)
    checkOutTime.setHours(hours, minutes, 0, 0)
  }

  return {
    staffMemberId: formData.staffMemberId,
    date,
    checkInTime,
    checkOutTime,
    status: formData.status,
    remarks: formData.remarks || undefined,
  }
}
