/**
 * Shift Assignment Form Component
 * Location: apps/hospital/components/shift/shift-assignment-form.tsx
 * Requirements: 4.1, 4.4
 * 
 * Form for assigning staff members to shifts, supporting both
 * single and bulk assignments.
 */

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  CardDescription,
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Badge,
  Input,
} from '@healthai/ui'
import {
  Loader2,
  AlertCircle,
  CheckCircle,
  Users,
  Clock,
  UserPlus,
} from 'lucide-react'
import { useDepartmentList } from '@/lib/hooks/use-department'
import { useShiftList } from '@/lib/hooks/use-shift'
import { useStaffMemberList } from '@/lib/hooks/use-staff-member'
import { formatTimeDisplay } from '@/services/shift/shift.contract'

// =============================================================================
// TYPES
// =============================================================================

interface ShiftAssignmentFormProps {
  mode?: 'single' | 'bulk'
  preselectedShiftId?: string
  preselectedStaffId?: string
  onSuccess?: () => void
  onCancel?: () => void
}

// =============================================================================
// SCHEMAS
// =============================================================================

const assignmentFormSchema = z.object({
  staffMemberId: z.string().optional(),
  shiftId: z.string().min(1, 'Please select a shift'),
  effectiveFrom: z.string().min(1, 'Please select start date'),
  effectiveTo: z.string().optional(),
})

type AssignmentFormData = z.infer<typeof assignmentFormSchema>

// =============================================================================
// COMPONENT
// =============================================================================

export function ShiftAssignmentForm({
  mode = 'single',
  preselectedShiftId,
  preselectedStaffId,
  onSuccess,
  onCancel,
}: ShiftAssignmentFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)
  const [assignmentMode, setAssignmentMode] = useState<'single' | 'bulk'>(mode)
  const [departmentFilter, setDepartmentFilter] = useState<string>('all')
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>(
    preselectedStaffId ? [preselectedStaffId] : []
  )

  // Fetch departments
  const { data: departmentsData } = useDepartmentList({
    pageSize: 100,
    isActive: true,
  })
  const departments = departmentsData?.data ?? []

  // Fetch shifts
  const { data: shiftsData } = useShiftList({
    pageSize: 100,
    isActive: true,
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
  })
  const shifts = shiftsData?.data ?? [] as const

  // Fetch staff members
  const { data: staffData } = useStaffMemberList({
    pageSize: 100,
    status: 'active',
    departmentId: departmentFilter === 'all' ? undefined : departmentFilter,
  })
  const staffMembers = staffData?.data ?? []

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AssignmentFormData>({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      staffMemberId: preselectedStaffId || '',
      shiftId: preselectedShiftId || '',
      effectiveFrom: new Date().toISOString().split('T')[0],
      effectiveTo: '',
    },
  })

  const onSubmit = async (data: AssignmentFormData) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    // Validate based on mode
    if (assignmentMode === 'single' && !data.staffMemberId) {
      setSubmitError('Please select a staff member')
      return
    }
    if (assignmentMode === 'bulk' && selectedStaffIds.length === 0) {
      setSubmitError('Please select at least one staff member')
      return
    }

    try {
      const isBulk = assignmentMode === 'bulk'
      const url = isBulk
        ? '/api/v1/staff-shift-assignment/bulk'
        : '/api/v1/staff-shift-assignment'

      const body = isBulk
        ? {
            staffMemberIds: selectedStaffIds,
            shiftId: data.shiftId,
            effectiveFrom: data.effectiveFrom,
            effectiveTo: data.effectiveTo || undefined,
          }
        : {
            staffMemberId: data.staffMemberId,
            shiftId: data.shiftId,
            effectiveFrom: data.effectiveFrom,
            effectiveTo: data.effectiveTo || undefined,
          }

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to create assignment')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        setTimeout(() => router.push('/dashboard/settings/shifts/roster'), 1000)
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

  const toggleStaffSelection = (staffId: string) => {
    setSelectedStaffIds((prev) =>
      prev.includes(staffId)
        ? prev.filter((id) => id !== staffId)
        : [...prev, staffId]
    )
  }

  const selectAllStaff = () => {
    const allIds = staffMembers.map((s) => s.id)
    setSelectedStaffIds(allIds)
  }

  const clearAllStaff = () => {
    setSelectedStaffIds([])
  }

  return (
    <Card className="max-w-3xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-muted-foreground" />
          <CardTitle>Assign Staff to Shift</CardTitle>
        </div>
        <CardDescription>
          Assign one or more staff members to a shift schedule
        </CardDescription>

        {/* Mode Toggle */}
        <div className="flex gap-2 mt-4">
          <Button
            type="button"
            variant={assignmentMode === 'single' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAssignmentMode('single')}
          >
            Single Assignment
          </Button>
          <Button
            type="button"
            variant={assignmentMode === 'bulk' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setAssignmentMode('bulk')}
          >
            Bulk Assignment
          </Button>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {submitError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{submitError}</p>
            </div>
          )}

          {submitSuccess && (
            <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
              <CheckCircle className="h-5 w-5 text-green-600 flex-shrink-0" />
              <p className="text-sm text-green-700">Assignment created successfully!</p>
            </div>
          )}

          {/* Department Filter */}
          <div className="space-y-2">
            <Label>Filter by Department</Label>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger>
                <SelectValue placeholder="All departments" />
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
            <p className="text-xs text-muted-foreground">
              Filter shifts and staff by department
            </p>
          </div>

          {/* Shift Selection */}
          <div className="space-y-2">
            <Label>
              Select Shift <span className="text-destructive">*</span>
            </Label>
            <Controller
              name="shiftId"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a shift" />
                  </SelectTrigger>
                  <SelectContent>
                    {shifts.map((shift) => (
                      <SelectItem key={shift.id} value={shift.id}>
                        <div className="flex items-center gap-2">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          <span>{shift.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({formatTimeDisplay(shift.startTime)} - {formatTimeDisplay(shift.endTime)})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.shiftId && (
              <p className="text-sm text-destructive">{errors.shiftId.message}</p>
            )}
          </div>

          {/* Staff Selection - Single Mode */}
          {assignmentMode === 'single' && (
            <div className="space-y-2">
              <Label>
                Select Staff Member <span className="text-destructive">*</span>
              </Label>
              <Controller
                name="staffMemberId"
                control={control}
                render={({ field }) => (
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a staff member" />
                    </SelectTrigger>
                    <SelectContent>
                      {staffMembers.map((staff) => (
                        <SelectItem key={staff.id} value={staff.id}>
                          <div className="flex items-center gap-2">
                            <Users className="h-3 w-3 text-muted-foreground" />
                            <span>
                              {staff.firstName} {staff.lastName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ({staff.employeeId})
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {staff.category}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          {/* Staff Selection - Bulk Mode */}
          {assignmentMode === 'bulk' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  Select Staff Members <span className="text-destructive">*</span>
                </Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllStaff}
                  >
                    Select All
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearAllStaff}
                  >
                    Clear
                  </Button>
                </div>
              </div>
              <div className="border rounded-lg max-h-64 overflow-y-auto">
                {staffMembers.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">
                    No staff members found
                  </p>
                ) : (
                  staffMembers.map((staff) => (
                    <div
                      key={staff.id}
                      className="flex items-center gap-3 p-3 border-b last:border-b-0 hover:bg-muted/50 cursor-pointer"
                      onClick={() => toggleStaffSelection(staff.id)}
                    >
                      <Checkbox
                        checked={selectedStaffIds.includes(staff.id)}
                        onCheckedChange={() => toggleStaffSelection(staff.id)}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {staff.firstName} {staff.lastName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({staff.employeeId})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-xs">
                            {staff.category}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {staff.designation}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {selectedStaffIds.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedStaffIds.length} staff member(s) selected
                </p>
              )}
            </div>
          )}

          {/* Date Range */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Assignment Period
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="effectiveFrom">
                  Start Date <span className="text-destructive">*</span>
                </Label>
                <Controller
                  name="effectiveFrom"
                  control={control}
                  render={({ field }) => (
                    <Input
                      id="effectiveFrom"
                      type="date"
                      {...field}
                      disabled={isSubmitting}
                    />
                  )}
                />
                {errors.effectiveFrom && (
                  <p className="text-sm text-destructive">
                    {errors.effectiveFrom.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="effectiveTo">End Date (Optional)</Label>
                <Controller
                  name="effectiveTo"
                  control={control}
                  render={({ field }) => (
                    <Input
                      id="effectiveTo"
                      type="date"
                      {...field}
                      disabled={isSubmitting}
                    />
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty for ongoing assignment
                </p>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-2 border-t pt-6">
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
            {assignmentMode === 'bulk'
              ? `Assign ${selectedStaffIds.length} Staff`
              : 'Create Assignment'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
