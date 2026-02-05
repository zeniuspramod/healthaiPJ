/**
 * Shift Form Component
 * Location: apps/hospital/components/shift/shift-form.tsx
 * Requirements: 3.1, 3.2, 3.4
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardFooter,
  CardDescription,
  Button,
  Input,
  Label,
  Textarea,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Switch,
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle, Clock } from 'lucide-react'
import { useDepartmentList } from '@/lib/hooks/use-department'
import {
  type CreateShiftRequest,
  type ShiftType,
  type ShiftResponse,
  type DayOfWeek,
  calculateShiftDuration,
  dayOfWeekEnum,
} from '@/services/shift/shift.contract'
import { z } from 'zod'

// =============================================================================
// TYPES
// =============================================================================

interface ShiftFormProps {
  mode: 'create' | 'edit'
  initialData?: ShiftResponse
  onSuccess?: () => void
  onCancel?: () => void
}

// Form schema with explicit types for react-hook-form
const shiftFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(50, 'Name must be at most 50 characters'),
  code: z.string().min(2, 'Code must be at least 2 characters').max(10, 'Code must be at most 10 characters'),
  description: z.string().max(500).optional(),
  departmentId: z.string().optional(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Invalid time format'),
  duration: z.number().int().min(1).max(24),
  shiftType: z.enum(['regular', 'rotational', 'on_call']),
  daysOfWeek: z.array(z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'])),
  isActive: z.boolean(),
})

type ShiftFormData = z.infer<typeof shiftFormSchema>

// =============================================================================
// CONSTANTS
// =============================================================================

const SHIFT_TYPES: Array<{ value: ShiftType; label: string; description: string }> = [
  { value: 'regular', label: 'Regular', description: 'Standard fixed shift' },
  { value: 'rotational', label: 'Rotational', description: 'Rotating schedule by days' },
  { value: 'on_call', label: 'On Call', description: 'Available when needed' },
]

const DAYS_OF_WEEK: Array<{ value: DayOfWeek; label: string }> = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' },
]

// =============================================================================
// COMPONENT
// =============================================================================

export function ShiftForm({
  mode,
  initialData,
  onSuccess,
  onCancel,
}: ShiftFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Fetch departments for dropdown
  const { data: departmentsData } = useDepartmentList({
    pageSize: 100,
    isActive: true,
  })
  const departments = departmentsData?.data ?? []

  const {
    register,
    handleSubmit,
    control,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ShiftFormData>({
    resolver: zodResolver(shiftFormSchema),
    defaultValues: {
      name: initialData?.name || '',
      code: initialData?.code || '',
      description: initialData?.description || '',
      departmentId: initialData?.departmentId || undefined,
      startTime: initialData?.startTime || '09:00',
      endTime: initialData?.endTime || '17:00',
      duration: initialData?.duration || 8,
      shiftType: initialData?.shiftType || 'regular',
      daysOfWeek: (initialData?.daysOfWeek as DayOfWeek[]) || [],
      isActive: initialData?.isActive ?? true,
    },
  })

  const startTime = watch('startTime')
  const endTime = watch('endTime')
  const shiftType = watch('shiftType')
  const selectedDays = watch('daysOfWeek') || []

  // Auto-calculate duration when times change
  useEffect(() => {
    if (startTime && endTime) {
      const duration = calculateShiftDuration(startTime, endTime)
      setValue('duration', duration)
    }
  }, [startTime, endTime, setValue])

  const onSubmit = async (data: ShiftFormData) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      const url =
        mode === 'create'
          ? '/api/v1/shift'
          : `/api/v1/shift/${initialData?.id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to save shift')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        setTimeout(() => router.push('/dashboard/settings/shifts'), 1000)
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

  // Auto-generate code from name
  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value
    register('name').onChange(e)

    if (mode === 'create' && !watch('code')) {
      const code = name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 10)
      setValue('code', code)
    }
  }

  const toggleDay = (day: DayOfWeek) => {
    const current = selectedDays || []
    if (current.includes(day)) {
      setValue('daysOfWeek', current.filter((d) => d !== day))
    } else {
      setValue('daysOfWeek', [...current, day])
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-muted-foreground" />
          <CardTitle>
            {mode === 'create' ? 'Add New Shift' : 'Edit Shift'}
          </CardTitle>
        </div>
        <CardDescription>
          {mode === 'create'
            ? 'Create a new shift schedule for your hospital'
            : 'Update shift information'}
        </CardDescription>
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
              <p className="text-sm text-green-700">Shift saved successfully!</p>
            </div>
          )}

          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Basic Information
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Shift Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  {...register('name')}
                  onChange={handleNameChange}
                  placeholder="e.g., Morning Shift"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.name}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="code">
                  Shift Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="code"
                  {...register('code')}
                  placeholder="e.g., MORN"
                  className="uppercase font-mono"
                  disabled={isSubmitting || mode === 'edit'}
                  aria-invalid={!!errors.code}
                />
                {errors.code && (
                  <p className="text-sm text-destructive">{errors.code.message}</p>
                )}
                {mode === 'edit' && (
                  <p className="text-xs text-muted-foreground">
                    Code cannot be changed after creation
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Brief description of the shift"
                rows={2}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Timing */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Timing
            </h3>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startTime">
                  Start Time <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="startTime"
                  type="time"
                  {...register('startTime')}
                  disabled={isSubmitting}
                  aria-invalid={!!errors.startTime}
                />
                {errors.startTime && (
                  <p className="text-sm text-destructive">{errors.startTime.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="endTime">
                  End Time <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="endTime"
                  type="time"
                  {...register('endTime')}
                  disabled={isSubmitting}
                  aria-invalid={!!errors.endTime}
                />
                {errors.endTime && (
                  <p className="text-sm text-destructive">{errors.endTime.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Duration (hours)</Label>
                <Input
                  id="duration"
                  type="number"
                  {...register('duration', { valueAsNumber: true })}
                  disabled
                  className="bg-muted"
                />
                <p className="text-xs text-muted-foreground">Auto-calculated</p>
              </div>
            </div>
          </div>

          {/* Shift Type & Department */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Configuration
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Shift Type <span className="text-destructive">*</span></Label>
                <Controller
                  name="shiftType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        {SHIFT_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <div>
                              <span>{type.label}</span>
                              <span className="text-xs text-muted-foreground ml-2">
                                - {type.description}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.shiftType && (
                  <p className="text-sm text-destructive">{errors.shiftType.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Department</Label>
                <Controller
                  name="departmentId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value || 'all'}
                      onValueChange={(v) => field.onChange(v === 'all' ? undefined : v)}
                      disabled={isSubmitting}
                    >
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
                  )}
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty for hospital-wide shift
                </p>
              </div>
            </div>

            {/* Days of Week for Rotational Shifts */}
            {shiftType === 'rotational' && (
              <div className="space-y-2">
                <Label>Days of Week</Label>
                <div className="flex flex-wrap gap-2">
                  {DAYS_OF_WEEK.map((day) => (
                    <Button
                      key={day.value}
                      type="button"
                      variant={selectedDays.includes(day.value) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleDay(day.value)}
                      disabled={isSubmitting}
                    >
                      {day.label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Select days when this shift is active
                </p>
              </div>
            )}
          </div>

          {/* Status */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <Label htmlFor="isActive">Active Status</Label>
                <p className="text-sm text-muted-foreground">
                  Inactive shifts won&apos;t appear in assignment lists
                </p>
              </div>
              <Controller
                name="isActive"
                control={control}
                render={({ field }) => (
                  <Switch
                    id="isActive"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={isSubmitting}
                  />
                )}
              />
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
            {mode === 'create' ? 'Create Shift' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
