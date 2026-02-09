/**
 * Role Form Component
 * Location: apps/hospital/components/role/role-form.tsx
 * Requirements: 7.2, 7.10
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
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
  Skeleton,
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle, Shield, Copy } from 'lucide-react'
import {
  createRoleRequestSchema,
  type CreateRoleRequest,
  type RoleDetailResponse,
} from '@/services/role'
import { useRole } from '@/lib/hooks/use-role'

// ============================================================================
// TYPES
// ============================================================================

interface RoleFormProps {
  mode: 'create' | 'edit'
  initialData?: RoleDetailResponse
  onSuccess?: () => void
  onCancel?: () => void
}

// ============================================================================
// COMPONENT
// ============================================================================

export function RoleForm({ mode, initialData, onSuccess, onCancel }: RoleFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const cloneId = searchParams.get('clone')

  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Fetch source role if cloning
  const { data: sourceRole, isLoading: isLoadingSource } = useRole(
    mode === 'create' && cloneId ? cloneId : undefined
  )

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRoleRequest>({
    resolver: zodResolver(createRoleRequestSchema),
    defaultValues: {
      name: initialData?.name || '',
      displayName: initialData?.displayName || '',
      description: initialData?.description || '',
    },
  })

  // Pre-fill form when cloning
  useEffect(() => {
    if (sourceRole && mode === 'create') {
      reset({
        name: '',
        displayName: `${sourceRole.displayName} (Copy)`,
        description: sourceRole.description || '',
      })
    }
  }, [sourceRole, mode, reset])

  const isCloning = mode === 'create' && !!cloneId

  const onSubmit = async (data: CreateRoleRequest) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      let url: string
      let method: string
      let body: Record<string, unknown>

      if (isCloning && cloneId) {
        // Clone request
        url = '/api/v1/role'
        method = 'POST'
        body = { sourceRoleId: cloneId, ...data }
      } else if (mode === 'create') {
        // Create request
        url = '/api/v1/role'
        method = 'POST'
        body = data
      } else {
        // Update request
        url = `/api/v1/role/${initialData?.id}`
        method = 'PUT'
        body = { displayName: data.displayName, description: data.description }
      }

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to save role')
      }

      setSubmitSuccess(true)

      if (onSuccess) {
        onSuccess()
      } else {
        // Navigate to role detail page after short delay
        setTimeout(() => {
          router.push(`/dashboard/settings/roles/${result.data.id}`)
        }, 1000)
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

  // Auto-generate name from displayName
  const handleDisplayNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const displayName = e.target.value
    register('displayName').onChange(e)

    // Only auto-generate name in create mode and if name is empty
    if (mode === 'create' && !watch('name')) {
      const name = displayName
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 50)
      setValue('name', name)
    }
  }

  if (isLoadingSource) {
    return <RoleFormSkeleton />
  }

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center gap-2">
          {isCloning ? (
            <Copy className="h-5 w-5 text-muted-foreground" />
          ) : (
            <Shield className="h-5 w-5 text-muted-foreground" />
          )}
          <CardTitle>
            {isCloning
              ? 'Clone Role'
              : mode === 'create'
                ? 'Create New Role'
                : 'Edit Role'}
          </CardTitle>
        </div>
        <CardDescription>
          {isCloning
            ? `Creating a copy of "${sourceRole?.displayName}" with all its permissions`
            : mode === 'create'
              ? 'Create a custom role with specific permissions'
              : 'Update role information'}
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
              <p className="text-sm text-green-700">Role saved successfully!</p>
            </div>
          )}

          {/* Role Information */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="displayName">
                Display Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="displayName"
                {...register('displayName')}
                onChange={handleDisplayNameChange}
                placeholder="e.g., Senior Doctor"
                disabled={isSubmitting}
                aria-invalid={!!errors.displayName}
              />
              {errors.displayName && (
                <p className="text-sm text-destructive">{errors.displayName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">
                System Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                {...register('name')}
                placeholder="e.g., senior_doctor"
                className="font-mono"
                disabled={isSubmitting || mode === 'edit'}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {mode === 'edit'
                  ? 'System name cannot be changed after creation'
                  : 'Lowercase letters and underscores only. Used for system identification.'}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Brief description of this role's responsibilities"
                rows={3}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {/* Clone Info */}
          {isCloning && sourceRole && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-700">
                This role will be created with {sourceRole.permissionCount} permissions
                copied from &quot;{sourceRole.displayName}&quot;.
              </p>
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
            {isCloning
              ? 'Clone Role'
              : mode === 'create'
                ? 'Create Role'
                : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

export function RoleFormSkeleton() {
  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64 mt-2" />
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-24 w-full" />
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2 border-t pt-6">
        <Skeleton className="h-10 w-20" />
        <Skeleton className="h-10 w-28" />
      </CardFooter>
    </Card>
  )
}
