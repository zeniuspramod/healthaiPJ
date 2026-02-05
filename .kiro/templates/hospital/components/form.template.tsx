/**
 * Hospital Portal - Form Component Template
 *
 * PURPOSE: Form with react-hook-form + zod validation
 * Handles create and edit modes with proper error handling
 *
 * PRINCIPLES:
 * - Type Safety: Zod schema validation
 * - UX: Inline validation, loading states, error messages
 * - Accessibility: Labels, error announcements
 * - India-Specific: Phone, Aadhaar, ABHA validation
 *
 * FILE NAMING: {domain}-form.tsx
 * LOCATION: apps/hospital/components/{domain}/{domain}-form.tsx
 * MAX LINES: 300
 */

'use client'

import { useState } from 'react'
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
} from '@healthai/ui'
import { Loader2, AlertCircle, CheckCircle } from 'lucide-react'

// ============================================================================
// SECTION 1: FORM SCHEMA
// ============================================================================

/**
 * Form validation schema
 * Define all fields with validation rules
 */
const formSchema = z.object({
  // Required fields
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Invalid mobile number. Must be 10 digits starting with 6-9'),

  // Optional fields
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  aadhaar: z
    .string()
    .regex(/^\d{12}$/, 'Invalid Aadhaar. Must be 12 digits')
    .optional()
    .or(z.literal('')),
  abhaNumber: z
    .string()
    .regex(/^\d{14}$/, 'Invalid ABHA. Must be 14 digits')
    .optional()
    .or(z.literal('')),

  // Select fields
  gender: z.enum(['male', 'female', 'other'], {
    required_error: 'Please select a gender',
  }),

  // Nested fields
  // address: z.object({
  //   line1: z.string().min(1, 'Address is required'),
  //   city: z.string().min(1, 'City is required'),
  //   state: z.string().min(1, 'State is required'),
  //   pincode: z.string().regex(/^\d{6}$/, 'Invalid pincode'),
  // }),
})

type FormData = z.infer<typeof formSchema>

// ============================================================================
// SECTION 2: COMPONENT PROPS
// ============================================================================

interface _Domain_FormProps {
  /** Mode: create or edit */
  mode: 'create' | 'edit'
  /** Initial data for edit mode */
  initialData?: Partial<FormData>
  /** ID for edit mode */
  id?: string
  /** Callback on success */
  onSuccess?: () => void
  /** Callback on cancel */
  onCancel?: () => void
}

// ============================================================================
// SECTION 3: COMPONENT
// ============================================================================

export function _Domain_Form({
  mode,
  initialData,
  id,
  onSuccess,
  onCancel,
}: _Domain_FormProps) {
  const router = useRouter()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // Initialize form with react-hook-form
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: initialData?.firstName || '',
      lastName: initialData?.lastName || '',
      phone: initialData?.phone || '',
      email: initialData?.email || '',
      aadhaar: initialData?.aadhaar || '',
      abhaNumber: initialData?.abhaNumber || '',
      gender: initialData?.gender,
    },
  })

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  /**
   * Handle form submission
   */
  const onSubmit = async (data: FormData) => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      const url = mode === 'create' ? '/api/v1/[domain]' : `/api/v1/[domain]/${id}`
      const method = mode === 'create' ? 'POST' : 'PUT'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Failed to save')
      }

      setSubmitSuccess(true)

      // Callback or redirect
      if (onSuccess) {
        onSuccess()
      } else {
        router.push('/[domain]')
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'An error occurred')
    }
  }

  /**
   * Handle cancel
   */
  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    } else {
      router.back()
    }
  }

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? 'Add New [Domain]' : 'Edit [Domain]'}
        </CardTitle>
      </CardHeader>

      <form onSubmit={handleSubmit(onSubmit)}>
        <CardContent className="space-y-6">
          {/* Error Alert */}
          {submitError && (
            <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <p className="text-sm text-destructive">{submitError}</p>
            </div>
          )}

          {/* Success Alert */}
          {submitSuccess && (
            <div className="flex items-center gap-2 p-4 bg-success/10 border border-success/20 rounded-md">
              <CheckCircle className="h-5 w-5 text-success" />
              <p className="text-sm text-success">Saved successfully!</p>
            </div>
          )}

          {/* Name Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">
                First Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="firstName"
                {...register('firstName')}
                disabled={isSubmitting}
                aria-invalid={!!errors.firstName}
              />
              {errors.firstName && (
                <p className="text-sm text-destructive">{errors.firstName.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="lastName">
                Last Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="lastName"
                {...register('lastName')}
                disabled={isSubmitting}
                aria-invalid={!!errors.lastName}
              />
              {errors.lastName && (
                <p className="text-sm text-destructive">{errors.lastName.message}</p>
              )}
            </div>
          </div>

          {/* Phone Field */}
          <div className="space-y-2">
            <Label htmlFor="phone">
              Mobile Number <span className="text-destructive">*</span>
            </Label>
            <div className="flex">
              <span className="inline-flex items-center px-3 bg-muted border border-r-0 rounded-l-md text-sm">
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

          {/* Email Field */}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              disabled={isSubmitting}
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          {/* Gender Select */}
          <div className="space-y-2">
            <Label htmlFor="gender">
              Gender <span className="text-destructive">*</span>
            </Label>
            <Select
              value={watch('gender')}
              onValueChange={(value) => setValue('gender', value as any)}
              disabled={isSubmitting}
            >
              <SelectTrigger id="gender" aria-invalid={!!errors.gender}>
                <SelectValue placeholder="Select gender" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
            {errors.gender && (
              <p className="text-sm text-destructive">{errors.gender.message}</p>
            )}
          </div>

          {/* India-Specific Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="aadhaar">Aadhaar Number</Label>
              <Input
                id="aadhaar"
                {...register('aadhaar')}
                placeholder="123456789012"
                maxLength={12}
                disabled={isSubmitting}
                aria-invalid={!!errors.aadhaar}
              />
              {errors.aadhaar && (
                <p className="text-sm text-destructive">{errors.aadhaar.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="abhaNumber">ABHA Number</Label>
              <Input
                id="abhaNumber"
                {...register('abhaNumber')}
                placeholder="12345678901234"
                maxLength={14}
                disabled={isSubmitting}
                aria-invalid={!!errors.abhaNumber}
              />
              {errors.abhaNumber && (
                <p className="text-sm text-destructive">{errors.abhaNumber.message}</p>
              )}
            </div>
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
            {mode === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [domain] with actual domain name
[ ] Replace [Domain] with actual domain in PascalCase
[ ] Update formSchema with actual fields
[ ] Update API URL
[ ] Add domain-specific fields
[ ] Add address fields if needed
[ ] Keep file under 300 lines
*/
