/**
 * Department Form Component
 * Location: apps/hospital/components/department/department-form.tsx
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
  CardDescription,
  Button,
  Input,
  Label,
  Textarea,
  Switch,
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle, Building2 } from 'lucide-react'
import {
  createDepartmentRequestSchema,
  type CreateDepartmentRequest,
  type DepartmentResponse,
} from '@/services/department/department.contract'

// =============================================================================
// TYPES
// =============================================================================

interface DepartmentFormProps {
  mode: 'create' | 'edit'
  initialData?: DepartmentResponse
  onSuccess?: () => void
  onCancel?: () => void
}

// =============================================================================
// COMPONENT
// =============================================================================

export function DepartmentForm({
  mode,
  initialData,
  onSuccess,
  onCancel,
}: DepartmentFormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateDepartmentRequest>({
    resolver: zodResolver(createDepartmentRequestSchema),
    defaultValues: {
      name: initialData?.name || '',
      code: initialData?.code || '',
      description: initialData?.description || '',
      phone: initialData?.phone || '',
      email: initialData?.email || '',
      location: initialData?.location || '',
      headOfDepartmentId: initialData?.headOfDepartmentId || undefined,
    },
  })

  const onSubmit = async (data: CreateDepartmentRequest) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      const url =
        mode === 'create'
          ? '/api/v1/department'
          : `/api/v1/department/${initialData?.id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to save department')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        // Navigate back to list after short delay
        setTimeout(() => router.push('/dashboard/settings/departments'), 1000)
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

    // Only auto-generate code in create mode and if code is empty
    if (mode === 'create' && !watch('code')) {
      const code = name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 10)
      setValue('code', code)
    }
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-muted-foreground" />
          <CardTitle>
            {mode === 'create' ? 'Add New Department' : 'Edit Department'}
          </CardTitle>
        </div>
        <CardDescription>
          {mode === 'create'
            ? 'Create a new department for your hospital'
            : 'Update department information'}
        </CardDescription>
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
              <p className="text-sm text-green-700">Department saved successfully!</p>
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
                  Department Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  {...register('name')}
                  onChange={handleNameChange}
                  placeholder="e.g., Cardiology"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.name}
                />
                {errors.name && (
                  <p className="text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="code">
                  Department Code <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="code"
                  {...register('code')}
                  placeholder="e.g., CARD"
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
                placeholder="Brief description of the department"
                rows={3}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                {...register('location')}
                placeholder="e.g., Building A, Floor 2"
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Contact Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium text-muted-foreground">
              Contact Information
            </h3>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm text-muted-foreground">
                    +91
                  </span>
                  <Input
                    id="phone"
                    {...register('phone')}
                    placeholder="9876543210"
                    className="rounded-l-none"
                    disabled={isSubmitting}
                    aria-invalid={!!errors.phone}
                  />
                </div>
                {errors.phone && (
                  <p className="text-sm text-destructive">{errors.phone.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  {...register('email')}
                  placeholder="cardiology@hospital.com"
                  disabled={isSubmitting}
                  aria-invalid={!!errors.email}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>
            </div>
          </div>

          {/* Status (Edit mode only) */}
          {mode === 'edit' && (
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground">Status</h3>
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <Label htmlFor="isActive">Active Status</Label>
                  <p className="text-sm text-muted-foreground">
                    Inactive departments won&apos;t appear in selection lists
                  </p>
                </div>
                <Switch
                  id="isActive"
                  checked={initialData?.isActive ?? true}
                  disabled={isSubmitting}
                />
              </div>
            </div>
          )}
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
            {mode === 'create' ? 'Create Department' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
