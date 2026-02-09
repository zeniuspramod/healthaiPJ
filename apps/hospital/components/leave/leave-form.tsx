/**
 * Leave Application Form Component
 * Location: apps/hospital/components/leave/leave-form.tsx
 * Requirements: 6.1, 6.3, 6.5 - Apply for leave with type, dates, reason
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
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
import { Loader2, AlertCircle, CheckCircle, Calendar, Upload } from 'lucide-react'
import { useStaffMemberList } from '@/lib/hooks/use-staff-member'
import { useLeaveBalance } from '@/lib/hooks/use-leave'
import {
  LEAVE_TYPE_LABELS,
  LONG_LEAVE_THRESHOLD_DAYS,
  requiresMedicalCertificate,
  calculateLeaveDays,
  type LeaveType,
} from '@/services/leave'

// ============================================================================
// TYPES
// ============================================================================

interface LeaveFormProps {
  mode: 'create' | 'edit'
  initialData?: Partial<FormData>
  id?: string
  onSuccess?: () => void
  onCancel?: () => void
}

// ============================================================================
// FORM SCHEMA
// ============================================================================

const formSchema = z.object({
  staffMemberId: z.string().min(1, 'Staff member is required'),
  leaveType: z.string().min(1, 'Leave type is required'),
  fromDate: z.string().min(1, 'From date is required'),
  toDate: z.string().min(1, 'To date is required'),
  reason: z.string().min(10, 'Reason must be at least 10 characters'),
  medicalCertificateUrl: z.string().optional(),
  handoverTo: z.string().optional(),
  handoverNotes: z.string().optional(),
  contactNumber: z.string().regex(/^[6-9]\d{9}$/, 'Invalid phone number').optional().or(z.literal('')),
})

type FormData = z.infer<typeof formSchema>

// ============================================================================
// CONSTANTS
// ============================================================================

const LEAVE_TYPE_OPTIONS = Object.entries(LEAVE_TYPE_LABELS) as [LeaveType, string][]

// ============================================================================
// COMPONENT
// ============================================================================

export function LeaveForm({
  mode,
  initialData,
  id,
  onSuccess,
  onCancel,
}: LeaveFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [totalDays, setTotalDays] = useState(0)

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
    resolver: zodResolver(formSchema),
    defaultValues: {
      staffMemberId: initialData?.staffMemberId || '',
      leaveType: initialData?.leaveType || '',
      fromDate: initialData?.fromDate || '',
      toDate: initialData?.toDate || '',
      reason: initialData?.reason || '',
      medicalCertificateUrl: initialData?.medicalCertificateUrl || '',
      handoverTo: initialData?.handoverTo || '',
      handoverNotes: initialData?.handoverNotes || '',
      contactNumber: initialData?.contactNumber || '',
    },
  })

  const selectedStaffId = watch('staffMemberId')
  const selectedLeaveType = watch('leaveType') as LeaveType
  const fromDate = watch('fromDate')
  const toDate = watch('toDate')

  // Fetch leave balance for selected staff
  const { data: balanceData } = useLeaveBalance(selectedStaffId || undefined)

  const staffMembers = staffData?.data ?? []

  // Calculate total days when dates change
  useEffect(() => {
    if (fromDate && toDate) {
      const days = calculateLeaveDays(new Date(fromDate), new Date(toDate))
      setTotalDays(days)
    } else {
      setTotalDays(0)
    }
  }, [fromDate, toDate])

  // Check if medical certificate is required
  const needsMedicalCert = selectedLeaveType && requiresMedicalCertificate(selectedLeaveType)

  // Check if handover is required (long leave)
  const needsHandover = totalDays >= LONG_LEAVE_THRESHOLD_DAYS

  // Get available balance for selected leave type
  const availableBalance = balanceData?.balances.find(
    (b) => b.leaveType === selectedLeaveType
  )?.available

  const onSubmit = async (formData: FormData) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      const payload = {
        staffMemberId: formData.staffMemberId,
        leaveType: formData.leaveType,
        fromDate: new Date(formData.fromDate),
        toDate: new Date(formData.toDate),
        totalDays,
        reason: formData.reason,
        medicalCertificateUrl: formData.medicalCertificateUrl || undefined,
        handoverTo: formData.handoverTo || undefined,
        handoverNotes: formData.handoverNotes || undefined,
        contactNumber: formData.contactNumber || undefined,
      }

      const url = mode === 'create' ? '/api/v1/leave' : `/api/v1/leave/${id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to submit leave request')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        router.push('/dashboard/settings/leave')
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

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-muted-foreground" />
          <CardTitle>
            {mode === 'create' ? 'Apply for Leave' : 'Edit Leave Request'}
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
              <p className="text-sm text-green-700">Leave request submitted successfully!</p>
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

          {/* Leave Type */}
          <div className="space-y-2">
            <Label htmlFor="leaveType">
              Leave Type <span className="text-destructive">*</span>
            </Label>
            <Select
              value={selectedLeaveType}
              onValueChange={(value) => setValue('leaveType', value)}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select leave type" />
              </SelectTrigger>
              <SelectContent>
                {LEAVE_TYPE_OPTIONS.map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.leaveType && (
              <p className="text-sm text-destructive">{errors.leaveType.message}</p>
            )}
            {/* Show available balance */}
            {selectedLeaveType && availableBalance !== undefined && (
              <p className="text-sm text-muted-foreground">
                Available balance: {availableBalance === -1 ? 'Unlimited' : `${availableBalance} days`}
              </p>
            )}
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fromDate">
                From Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="fromDate"
                type="date"
                {...register('fromDate')}
                disabled={isSubmitting}
                min={formatDateForInput(new Date())}
              />
              {errors.fromDate && (
                <p className="text-sm text-destructive">{errors.fromDate.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="toDate">
                To Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="toDate"
                type="date"
                {...register('toDate')}
                disabled={isSubmitting}
                min={fromDate || formatDateForInput(new Date())}
              />
              {errors.toDate && (
                <p className="text-sm text-destructive">{errors.toDate.message}</p>
              )}
            </div>
          </div>

          {/* Total Days Display */}
          {totalDays > 0 && (
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm font-medium">
                Total Leave Days: <span className="text-primary">{totalDays}</span>
              </p>
            </div>
          )}

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="reason">
              Reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason"
              {...register('reason')}
              placeholder="Please provide a detailed reason for your leave request..."
              disabled={isSubmitting}
              rows={3}
            />
            {errors.reason && (
              <p className="text-sm text-destructive">{errors.reason.message}</p>
            )}
          </div>

          {/* Medical Certificate (Requirement 6.3) */}
          {needsMedicalCert && (
            <div className="space-y-2">
              <Label htmlFor="medicalCertificateUrl">
                Medical Certificate URL <span className="text-destructive">*</span>
              </Label>
              <Input
                id="medicalCertificateUrl"
                {...register('medicalCertificateUrl')}
                placeholder="Enter certificate URL..."
                disabled={isSubmitting}
              />
              <p className="text-xs text-muted-foreground">
                Medical certificate is required for sick leave
              </p>
            </div>
          )}

          {/* Handover Section (Requirement 6.5) */}
          {needsHandover && (
            <div className="space-y-4 p-4 border rounded-md">
              <h4 className="font-medium">Handover Details (Required for leave &gt; 3 days)</h4>
              
              <div className="space-y-2">
                <Label htmlFor="handoverTo">
                  Handover To <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={watch('handoverTo')}
                  onValueChange={(value) => setValue('handoverTo', value)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select handover person" />
                  </SelectTrigger>
                  <SelectContent>
                    {staffMembers
                      .filter((s) => s.id !== selectedStaffId)
                      .map((staff) => (
                        <SelectItem key={staff.id} value={staff.id}>
                          {staff.fullName} ({staff.employeeId})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="handoverNotes">Handover Notes</Label>
                <Textarea
                  id="handoverNotes"
                  {...register('handoverNotes')}
                  placeholder="Describe pending tasks and responsibilities..."
                  disabled={isSubmitting}
                  rows={2}
                />
              </div>
            </div>
          )}

          {/* Contact Number */}
          <div className="space-y-2">
            <Label htmlFor="contactNumber">Contact Number During Leave</Label>
            <Input
              id="contactNumber"
              {...register('contactNumber')}
              placeholder="10-digit mobile number"
              disabled={isSubmitting}
              maxLength={10}
            />
            {errors.contactNumber && (
              <p className="text-sm text-destructive">{errors.contactNumber.message}</p>
            )}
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
            {mode === 'create' ? 'Submit Request' : 'Save Changes'}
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
