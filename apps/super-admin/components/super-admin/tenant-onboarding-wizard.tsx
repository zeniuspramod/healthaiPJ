'use client'

import { useState } from 'react'
import {
  Button,
  Progress,
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@healthai/ui'
import { AlertCircle, Check, Loader2 } from 'lucide-react'

// Step interfaces
export interface ContactInfo {
  name: string
  email: string
  phone: string
  title?: string
}

export interface LicenseAssignment {
  licenseId: string
  quantity?: number
  transactionLimit?: number
  rateLimit?: number
}

export interface IntegrationAssignment {
  templateId: string
  name: string
}

export interface TenantAdminInfo {
  firstName: string
  lastName: string
  email: string
  phone: string
}

export interface TenantFormData {
  // Step 1: Basic Details
  name: string
  type: string
  street: string
  city: string
  state: string
  zipCode: string
  country: string
  phone: string
  email: string
  timezone: string
  parentTenantId?: string
  // New Context-Aware Fields
  orgCode: string // e.g. "APOLLO-MUM"
  organizationTypeId?: string // ID of the selected Organization Type

  // Step 2: Contacts
  primaryContact: ContactInfo
  adminContact?: ContactInfo
  billingContact?: ContactInfo

  // Step 3: Specialties (Optional)
  specialtyIds: string[]

  // Step 4: Deployment Model (Required)
  deploymentModel: 'shared' | 'isolated' | ''
  subdomain?: string

  // Database Configuration (for isolated deployments)
  databaseProvisioningMode?: 'existing' | 'new'
  databaseConnectionConfig?: {
    host: string
    port: number
    username: string
    password: string
    ssl?: boolean
  }

  // Step 5: Subscription Plan (Optional) - replaces individual licenses
  subscriptionPlanId?: string

  // Step 6: Integrations (Optional)
  integrations: IntegrationAssignment[]

  // Step 7: Administrators (Optional)
  administrators: TenantAdminInfo[]

  // Deprecated: kept for backward compatibility
  licenses?: LicenseAssignment[]
}

export interface StepProps {
  data: TenantFormData
  onChange: (data: Partial<TenantFormData>) => void
  onNext: () => void
  onBack: () => void
  onSkip?: () => void
}

export interface WizardStep {
  id: string
  title: string
  description: string
  optional: boolean
  component: React.ComponentType<StepProps>
}

interface TenantOnboardingWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: (tenantId: string) => void
  steps: WizardStep[]
  initialData?: Partial<TenantFormData>
}

interface TenantCreationState {
  status:
    | 'idle'
    | 'creating-tenant'
    | 'provisioning-database'
    | 'creating-administrators'
    | 'complete'
    | 'error'
  tenantId?: string
  error?: string
  progress: {
    tenantCreated: boolean
    databaseProvisioned: boolean
    administratorsCreated: boolean
  }
  administratorProgress?: {
    total: number
    completed: number
    current?: string // Current administrator being created
    errors: Array<{
      email: string
      error: string
    }>
  }
  canRetryAdministrators?: boolean // Whether administrator creation can be retried
}

const initialFormData: TenantFormData = {
  name: '',
  type: '',
  street: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'USA',
  phone: '',
  email: '',
  timezone: 'UTC',
  orgCode: '',
  organizationTypeId: undefined,
  primaryContact: { name: '', email: '', phone: '', title: '' },
  adminContact: undefined,
  billingContact: undefined,
  specialtyIds: [],
  deploymentModel: '',
  subscriptionPlanId: undefined,
  integrations: [],
  administrators: [],
}

export function TenantOnboardingWizard({
  open,
  onOpenChange,
  onSuccess,
  steps,
  initialData,
}: TenantOnboardingWizardProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0)
  const [formData, setFormData] = useState<TenantFormData>({
    ...initialFormData,
    ...initialData,
    // Ensure nested objects are merged correctly if needed, but for now top-level merge + select specific fields is fine.
    primaryContact: { ...initialFormData.primaryContact, ...initialData?.primaryContact },
  })
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showDeleteConfirmDialog, setShowDeleteConfirmDialog] = useState(false)
  const [creationState, setCreationState] = useState<TenantCreationState>({
    status: 'idle',
    progress: {
      tenantCreated: false,
      databaseProvisioned: false,
      administratorsCreated: false,
    },
    administratorProgress: {
      total: 0,
      completed: 0,
      errors: [],
    },
  })

  const currentStep = steps[currentStepIndex]
  const progress = ((currentStepIndex + 1) / steps.length) * 100

  const handleChange = (data: Partial<TenantFormData>) => {
    setFormData((prev) => ({ ...prev, ...data }))
    setError(null)
  }

  const validateStep = async (): Promise<boolean> => {
    // Step 1: Basic Details validation
    if (currentStepIndex === 0) {
      const missingFields = []
      if (!formData.name.trim()) missingFields.push('name')
      if (!formData.type) missingFields.push('type')
      if (!formData.street.trim()) missingFields.push('street')
      if (!formData.city.trim()) missingFields.push('city')
      if (!formData.state.trim()) missingFields.push('state')
      if (!formData.zipCode.trim()) missingFields.push('zipCode')
      if (!formData.country.trim()) missingFields.push('country')
      if (!formData.phone.trim()) missingFields.push('phone')
      if (!formData.email.trim()) missingFields.push('email')

      if (missingFields.length > 0) {
        console.log('Validation failed. Missing fields:', missingFields)
        setError(`Please fill in all required fields: ${missingFields.join(', ')}`)
        return false
      }

      // Check email uniqueness
      try {
        const response = await fetch(
          `/api/tenants/check-email?email=${encodeURIComponent(formData.email)}`
        )
        const result = await response.json()
        if (!result.available) {
          setError('This email is already in use by another tenant')
          return false
        }
      } catch (err) {
        console.error('Error checking email:', err)
      }
    }

    // Step 2: Contacts validation
    if (currentStepIndex === 1) {
      if (
        !formData.primaryContact.name.trim() ||
        !formData.primaryContact.email.trim() ||
        !formData.primaryContact.phone.trim()
      ) {
        setError('Please fill in all required primary contact fields')
        return false
      }
    }

    // Step 4: Database configuration validation
    if (currentStepIndex === 3) {
      if (!formData.deploymentModel) {
        setError('Please select a deployment model')
        return false
      }

      // Validate database configuration for isolated deployments
      if (formData.deploymentModel === 'isolated') {
        // For isolated deployments, ensure automatic provisioning is set
        if (!formData.databaseProvisioningMode || formData.databaseProvisioningMode !== 'new') {
          setError('Isolated deployments require automatic database provisioning')
          return false
        }

        // Ensure subdomain is available for isolated deployments
        if (!formData.subdomain?.trim()) {
          setError('Subdomain is required for isolated deployments')
          return false
        }

        // No additional validation needed for automatic provisioning
        // The provisioning will happen after tenant creation
      }
    }

    return true
  }

  const handleNext = async () => {
    const isValid = await validateStep()
    if (!isValid) return

    // If this is the review step, submit the form
    if (currentStepIndex === steps.length - 1) {
      await handleSubmit()
      return
    }

    if (currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1)
      setError(null)
    }
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    setError(null)
    setCreationState({
      status: 'creating-tenant',
      progress: {
        tenantCreated: false,
        databaseProvisioned: false,
        administratorsCreated: false,
      },
      administratorProgress: {
        total: formData.administrators.length,
        completed: 0,
        errors: [],
      },
    })

    try {
      // Step 1: Create tenant first
      const apiData = {
        ...formData,
        // Store database configuration for post-creation provisioning
        databaseConnectionConfig: formData.databaseConnectionConfig,
        databaseProvisioningMode: formData.databaseProvisioningMode,
      }

      const response = await fetch('/api/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiData),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || errorData.error || 'Failed to create tenant')
      }

      const result = await response.json()

      // Update progress - tenant created successfully
      setCreationState((prev) => ({
        ...prev,
        status: 'provisioning-database',
        tenantId: result.id,
        progress: {
          ...prev.progress,
          tenantCreated: true,
        },
      }))

      // Step 2: Provision database if isolated deployment
      if (formData.deploymentModel === 'isolated') {
        try {
          await provisionDatabaseForTenant(result.id, formData)

          // Update progress - database provisioned successfully
          setCreationState((prev) => ({
            ...prev,
            status: 'creating-administrators',
            progress: {
              ...prev.progress,
              databaseProvisioned: true,
            },
          }))
        } catch (dbError) {
          // Database provisioning failed - provide rollback information
          setCreationState((prev) => ({
            ...prev,
            status: 'error',
            error: `Database provisioning failed: ${dbError instanceof Error ? dbError.message : 'Unknown error'}. Tenant created successfully (ID: ${result.id}). You can configure the database later from the tenant details page.`,
          }))
          return // Don't proceed to success
        }
      } else {
        // For shared deployment, mark database as "provisioned" (no action needed)
        setCreationState((prev) => ({
          ...prev,
          status: 'creating-administrators',
          progress: {
            ...prev.progress,
            databaseProvisioned: true,
          },
        }))
      }

      // Step 3: Administrators are created by the backend API during tenant creation
      // We just need to update the UI progress
      if (formData.administrators.length > 0) {
        setCreationState((prev) => ({
          ...prev,
          status: 'complete',
          progress: {
            ...prev.progress,
            administratorsCreated: true,
          },
          administratorProgress: {
            ...prev.administratorProgress!,
            completed: formData.administrators.length, // Update completed count
          },
        }))
      } else {
        setCreationState((prev) => ({
          ...prev,
          status: 'complete',
          progress: {
            ...prev.progress,
            administratorsCreated: true,
          },
        }))
      }

      // Success - reset form and close dialog
      setTimeout(() => {
        setFormData(initialFormData)
        setCurrentStepIndex(0)
        setCreationState({
          status: 'idle',
          progress: {
            tenantCreated: false,
            databaseProvisioned: false,
            administratorsCreated: false,
          },
          administratorProgress: {
            total: 0,
            completed: 0,
            errors: [],
          },
        })
        onOpenChange(false)

        // Call success callback
        onSuccess(result.id)
      }, 2000) // Show success state for 2 seconds
    } catch (err: any) {
      setCreationState((prev) => ({
        ...prev,
        status: 'error',
        error: err.message,
      }))
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Helper function to create administrators for tenant with retry logic
  const createAdministrators = async (tenantId: string, administrators: TenantAdminInfo[]) => {
    const MAX_RETRIES = 2
    const RETRY_DELAY = 1000 // 1 second

    for (let i = 0; i < administrators.length; i++) {
      const admin = administrators[i]
      let lastError: Error | null = null
      let success = false

      // Update progress to show current administrator being created
      setCreationState((prev) => ({
        ...prev,
        administratorProgress: {
          ...prev.administratorProgress!,
          current: admin.email,
        },
      }))

      // Retry logic for administrator creation
      for (let attempt = 0; attempt <= MAX_RETRIES && !success; attempt++) {
        try {
          if (attempt > 0) {
            // Add delay before retry
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY * attempt))

            // Update progress to show retry attempt
            setCreationState((prev) => ({
              ...prev,
              administratorProgress: {
                ...prev.administratorProgress!,
                current: `${admin.email} (retry ${attempt}/${MAX_RETRIES})`,
              },
            }))
          }

          const response = await fetch(`/api/tenants/${tenantId}/admins`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              firstName: admin.firstName,
              lastName: admin.lastName,
              email: admin.email,
              phone: admin.phone,
              role: 'admin',
            }),
          })

          if (!response.ok) {
            const errorData = await response.json()
            const errorMessage = getSpecificErrorMessage(errorData, admin.email)
            throw new Error(errorMessage)
          }

          // Success - update progress
          setCreationState((prev) => ({
            ...prev,
            administratorProgress: {
              ...prev.administratorProgress!,
              completed: prev.administratorProgress!.completed + 1,
              current: undefined,
            },
          }))

          success = true
          console.log(
            `Successfully created administrator: ${admin.email}${attempt > 0 ? ` (after ${attempt} retries)` : ''}`
          )
        } catch (error) {
          lastError = error instanceof Error ? error : new Error('Unknown error')
          console.error(
            `Attempt ${attempt + 1} failed for administrator ${admin.email}:`,
            lastError.message
          )
        }
      }

      // If all retries failed, track the error
      if (!success && lastError) {
        setCreationState((prev) => ({
          ...prev,
          administratorProgress: {
            ...prev.administratorProgress!,
            errors: [
              ...prev.administratorProgress!.errors,
              {
                email: admin.email,
                error: `${lastError.message} (failed after ${MAX_RETRIES + 1} attempts)`,
              },
            ],
            current: undefined,
          },
        }))

        console.error(
          `Failed to create administrator ${admin.email} after ${MAX_RETRIES + 1} attempts:`,
          lastError
        )
      }
    }

    // Check if any administrators failed to create
    const finalState = creationState.administratorProgress
    if (finalState && finalState.errors.length > 0) {
      const successCount = finalState.completed
      const failureCount = finalState.errors.length
      throw new Error(
        `${failureCount} of ${administrators.length} administrators failed to create. ${successCount} were created successfully. Failed: ${finalState.errors.map((e) => e.email).join(', ')}`
      )
    }
  }

  // Helper function to get specific error messages for administrator creation
  const getSpecificErrorMessage = (errorData: any, email: string): string => {
    const baseMessage =
      errorData.error?.message || errorData.error || `Failed to create administrator: ${email}`

    // Check for specific error types and provide helpful messages
    if (baseMessage.includes('duplicate') || baseMessage.includes('already exists')) {
      return `Administrator with email ${email} already exists in the system`
    }

    if (baseMessage.includes('invalid email')) {
      return `Invalid email format for administrator: ${email}`
    }

    if (baseMessage.includes('database') || baseMessage.includes('connection')) {
      return `Database connection error while creating administrator ${email}. This may be temporary.`
    }

    if (baseMessage.includes('permission') || baseMessage.includes('unauthorized')) {
      return `Permission denied while creating administrator ${email}. Check system permissions.`
    }

    if (baseMessage.includes('validation')) {
      return `Validation error for administrator ${email}. Check that all required fields are provided.`
    }

    return baseMessage
  }

  // Helper function to provision database for tenant
  const provisionDatabaseForTenant = async (tenantId: string, formData: TenantFormData) => {
    if (formData.databaseProvisioningMode === 'new') {
      // Provision new database instance
      const response = await fetch(`/api/tenants/${tenantId}/database/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'new' }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          errorData.error?.message || errorData.error || 'Failed to provision new database'
        )
      }
    } else if (
      formData.databaseProvisioningMode === 'existing' &&
      formData.databaseConnectionConfig
    ) {
      // Provision database using existing PostgreSQL instance
      const response = await fetch(`/api/tenants/${tenantId}/database/provision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'existing',
          connectionConfig: formData.databaseConnectionConfig,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(
          errorData.error?.message ||
            errorData.error ||
            'Failed to provision database with existing instance'
        )
      }
    }
  }

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1)
      setError(null)
    }
  }

  const handleSkip = () => {
    if (currentStep.optional && currentStepIndex < steps.length - 1) {
      setCurrentStepIndex((prev) => prev + 1)
      setError(null)
    }
  }

  const handleCancelClick = () => {
    setShowCancelDialog(true)
  }

  const handleCancelConfirm = () => {
    setFormData(initialFormData)
    setCurrentStepIndex(0)
    setError(null)
    setShowCancelDialog(false)
    onOpenChange(false)
  }

  const handleDeleteTenant = () => {
    setShowDeleteConfirmDialog(true)
  }

  const handleDeleteConfirm = async () => {
    if (!creationState.tenantId) return

    setIsSubmitting(true)
    setShowDeleteConfirmDialog(false)

    try {
      const response = await fetch(`/api/tenants/${creationState.tenantId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        // Reset form and close dialog
        setFormData(initialFormData)
        setCurrentStepIndex(0)
        setCreationState({
          status: 'idle',
          progress: {
            tenantCreated: false,
            databaseProvisioned: false,
            administratorsCreated: false,
          },
          administratorProgress: {
            total: 0,
            completed: 0,
            errors: [],
          },
        })
        setError(null)
        onOpenChange(false)
      } else {
        const errorData = await response.json()
        setError(
          `Failed to delete tenant: ${errorData.error?.message || errorData.error || 'Unknown error'}`
        )
      }
    } catch (err) {
      setError(`Failed to delete tenant: ${err instanceof Error ? err.message : 'Unknown error'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRetryAdministrators = async () => {
    if (!creationState.tenantId || !creationState.canRetryAdministrators) return

    setIsSubmitting(true)
    setError(null)

    // Reset administrator progress and retry only failed administrators
    const failedAdministrators = formData.administrators.filter((admin) =>
      creationState.administratorProgress?.errors.some((error) => error.email === admin.email)
    )

    setCreationState((prev) => ({
      ...prev,
      status: 'creating-administrators',
      error: undefined,
      canRetryAdministrators: false,
      administratorProgress: {
        ...prev.administratorProgress!,
        errors: [], // Clear previous errors
        current: undefined,
      },
    }))

    try {
      await createAdministrators(creationState.tenantId, failedAdministrators)

      // Update progress - administrators created successfully
      setCreationState((prev) => ({
        ...prev,
        status: 'complete',
        progress: {
          ...prev.progress,
          administratorsCreated: true,
        },
      }))
    } catch (adminError) {
      // Administrator creation failed again
      setCreationState((prev) => ({
        ...prev,
        status: 'error',
        error: `Administrator retry failed: ${adminError instanceof Error ? adminError.message : 'Unknown error'}. You can create administrators manually from the tenant details page.`,
        canRetryAdministrators: false, // Don't allow further retries
      }))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleJumpToStep = (index: number) => {
    if (index < currentStepIndex) {
      setCurrentStepIndex(index)
      setError(null)
    }
  }

  const StepComponent = currentStep.component

  if (!open) return null

  return (
    <>
      {/* Custom Modal Implementation */}
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center p-4"
        style={{ zIndex: 100 }}
        onClick={() => !isSubmitting && onOpenChange(false)}
      >
        <div
          className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b">
            <h2 className="text-2xl font-bold text-[#1E3A5F]">Create New Tenant</h2>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {/* Progress Indicator */}
            <div className="space-y-2 mb-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Step {currentStepIndex + 1} of {steps.length}
                </span>
                <span className="font-medium">{currentStep.title}</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {/* Step Navigation Breadcrumb */}
            <div className="flex flex-wrap gap-2 mb-6">
              {steps.map((step, index) => (
                <button
                  key={step.id}
                  onClick={() => handleJumpToStep(index)}
                  disabled={index > currentStepIndex}
                  className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs transition-colors ${
                    index === currentStepIndex
                      ? 'bg-[#FF6B35] text-white'
                      : index < currentStepIndex
                        ? 'bg-green-100 text-green-700 hover:bg-green-200 cursor-pointer'
                        : 'bg-muted text-muted-foreground cursor-not-allowed'
                  }`}
                >
                  {index < currentStepIndex && <Check className="h-3 w-3" />}
                  <span>{step.title}</span>
                  {step.optional && <span className="text-xs opacity-70">(Optional)</span>}
                </button>
              ))}
            </div>

            {/* Error Display */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Step Content */}
            <div className="py-4">
              <StepComponent
                data={formData}
                onChange={handleChange}
                onNext={handleNext}
                onBack={handleBack}
                onSkip={currentStep.optional ? handleSkip : undefined}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t bg-gray-50">
            {/* Progressive Creation Status */}
            {creationState.status !== 'idle' && (
              <div className="mb-4 p-4 bg-white border rounded-lg">
                <div className="space-y-3">
                  <h4 className="font-medium text-[#1E3A5F]">Creation Progress</h4>

                  {/* Tenant Creation Step */}
                  <div className="flex items-center gap-3">
                    {creationState.progress.tenantCreated ? (
                      <Check className="h-5 w-5 text-green-600" />
                    ) : creationState.status === 'creating-tenant' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                    ) : (
                      <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                    )}
                    <span
                      className={`text-sm ${
                        creationState.progress.tenantCreated
                          ? 'text-green-700'
                          : creationState.status === 'creating-tenant'
                            ? 'text-blue-700'
                            : 'text-gray-500'
                      }`}
                    >
                      Create tenant record
                    </span>
                  </div>

                  {/* Database Provisioning Step */}
                  {formData.deploymentModel === 'isolated' && (
                    <div className="flex items-center gap-3">
                      {creationState.progress.databaseProvisioned ? (
                        <Check className="h-5 w-5 text-green-600" />
                      ) : creationState.status === 'provisioning-database' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                      ) : (
                        <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                      )}
                      <span
                        className={`text-sm ${
                          creationState.progress.databaseProvisioned
                            ? 'text-green-700'
                            : creationState.status === 'provisioning-database'
                              ? 'text-blue-700'
                              : 'text-gray-500'
                        }`}
                      >
                        Provision isolated database
                      </span>
                    </div>
                  )}

                  {/* Administrator Creation Step */}
                  {formData.administrators.length > 0 && (
                    <div className="flex items-center gap-3">
                      {creationState.progress.administratorsCreated ? (
                        <Check className="h-5 w-5 text-green-600" />
                      ) : creationState.status === 'creating-administrators' ? (
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                      ) : (
                        <div className="h-5 w-5 rounded-full border-2 border-gray-300" />
                      )}
                      <span
                        className={`text-sm ${
                          creationState.progress.administratorsCreated
                            ? 'text-green-700'
                            : creationState.status === 'creating-administrators'
                              ? 'text-blue-700'
                              : 'text-gray-500'
                        }`}
                      >
                        Create administrators ({creationState.administratorProgress?.completed || 0}
                        /{creationState.administratorProgress?.total || 0})
                      </span>
                    </div>
                  )}

                  {/* Status Messages */}
                  {creationState.status === 'creating-tenant' && (
                    <p className="text-sm text-blue-600">Creating tenant record...</p>
                  )}
                  {creationState.status === 'provisioning-database' && (
                    <p className="text-sm text-blue-600">
                      {formData.databaseProvisioningMode === 'new'
                        ? 'Provisioning new database instance...'
                        : 'Setting up database in existing PostgreSQL instance...'}
                    </p>
                  )}
                  {creationState.status === 'creating-administrators' && (
                    <div className="text-sm text-blue-600">
                      <p>Creating administrators...</p>
                      {creationState.administratorProgress?.current && (
                        <p className="text-xs text-blue-500 mt-1">
                          Currently creating: {creationState.administratorProgress.current}
                        </p>
                      )}
                      {creationState.administratorProgress &&
                        creationState.administratorProgress.errors.length > 0 && (
                          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                            <p className="text-xs text-yellow-700 font-medium">
                              Some administrators failed to create:
                            </p>
                            <ul className="text-xs text-yellow-600 mt-1">
                              {creationState.administratorProgress.errors.map((error, index) => (
                                <li key={index}>
                                  • {error.email}: {error.error}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}
                  {creationState.status === 'complete' && (
                    <div className="text-sm text-green-600">
                      <p className="font-medium">✓ Tenant created successfully!</p>
                      <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded">
                        <p className="text-xs text-green-700 font-medium mb-2">
                          Resources Created:
                        </p>
                        <ul className="text-xs text-green-600 space-y-1">
                          <li>
                            • Tenant record: {formData.name} ({formData.type})
                          </li>
                          {formData.deploymentModel === 'isolated' && (
                            <li>• Isolated database: Provisioned and configured</li>
                          )}
                          {formData.deploymentModel === 'shared' && (
                            <li>• Database access: Configured for shared deployment</li>
                          )}
                          {formData.administrators.length > 0 && (
                            <li>
                              • Administrators:{' '}
                              {creationState.administratorProgress?.completed || 0} of{' '}
                              {creationState.administratorProgress?.total || 0} created
                              {creationState.administratorProgress &&
                                creationState.administratorProgress.completed > 0 && (
                                  <div className="ml-4 mt-1">
                                    <p className="text-xs text-green-500">
                                      Welcome emails sent to all administrators
                                    </p>
                                  </div>
                                )}
                            </li>
                          )}
                          {formData.specialtyIds.length > 0 && (
                            <li>• Specialties: {formData.specialtyIds.length} assigned</li>
                          )}
                          {formData.integrations.length > 0 && (
                            <li>• Integrations: {formData.integrations.length} configured</li>
                          )}
                        </ul>
                        {creationState.administratorProgress &&
                          creationState.administratorProgress.errors.length > 0 && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                              <p className="text-xs text-yellow-700 font-medium">
                                Administrator Creation Issues:
                              </p>
                              <ul className="text-xs text-yellow-600 mt-1">
                                {creationState.administratorProgress.errors.map((error, index) => (
                                  <li key={index}>
                                    • {error.email}: {error.error}
                                  </li>
                                ))}
                              </ul>
                              <p className="text-xs text-yellow-600 mt-1">
                                You can create these administrators later from the tenant details
                                page.
                              </p>
                            </div>
                          )}
                      </div>
                    </div>
                  )}
                  {creationState.status === 'error' && creationState.error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded">
                      <p className="text-sm text-red-700 mb-2">{creationState.error}</p>
                      {creationState.tenantId && (
                        <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                          <p className="text-xs text-blue-700 font-medium">Recovery Options:</p>
                          <ul className="text-xs text-blue-600 mt-1 space-y-1">
                            <li>
                              • <strong>Delete Tenant:</strong> Completely remove the created tenant
                              and any associated database resources
                            </li>
                            <li>
                              • <strong>Keep Tenant & Close:</strong> Keep the tenant record and
                              configure database later from the tenant details page
                            </li>
                          </ul>
                          <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                            <p className="text-xs text-yellow-700">
                              <strong>Note:</strong> If you choose "Delete Tenant", all data will be
                              permanently removed and cannot be recovered.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {/* Different buttons based on state */}
                {creationState.status === 'error' && creationState.tenantId ? (
                  // When tenant created but something failed - show recovery options
                  <>
                    {creationState.canRetryAdministrators && (
                      <Button
                        onClick={handleRetryAdministrators}
                        disabled={isSubmitting}
                        className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Retrying...
                          </>
                        ) : (
                          'Retry Administrators'
                        )}
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      onClick={handleDeleteTenant}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        'Delete Tenant'
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setFormData(initialFormData)
                        setCurrentStepIndex(0)
                        setCreationState({
                          status: 'idle',
                          progress: {
                            tenantCreated: false,
                            databaseProvisioned: false,
                            administratorsCreated: false,
                          },
                          administratorProgress: {
                            total: 0,
                            completed: 0,
                            errors: [],
                          },
                        })
                        setError(null)
                        onOpenChange(false)
                      }}
                      disabled={isSubmitting}
                    >
                      Keep Tenant & Close
                    </Button>
                  </>
                ) : creationState.status === 'error' ? (
                  // When tenant creation failed - just close
                  <Button
                    variant="outline"
                    onClick={() => {
                      setFormData(initialFormData)
                      setCurrentStepIndex(0)
                      setCreationState({
                        status: 'idle',
                        progress: {
                          tenantCreated: false,
                          databaseProvisioned: false,
                          administratorsCreated: false,
                        },
                        administratorProgress: {
                          total: 0,
                          completed: 0,
                          errors: [],
                        },
                      })
                      setError(null)
                      onOpenChange(false)
                    }}
                    disabled={isSubmitting}
                  >
                    Close
                  </Button>
                ) : (
                  // Normal cancel button for other states
                  <Button
                    variant="outline"
                    onClick={handleCancelClick}
                    disabled={isSubmitting || creationState.status === 'complete'}
                  >
                    {creationState.status === 'complete' ? 'Close' : 'Cancel'}
                  </Button>
                )}
              </div>

              <div className="flex gap-2">
                {currentStepIndex > 0 && creationState.status === 'idle' && (
                  <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
                    Back
                  </Button>
                )}

                {currentStep.optional &&
                  currentStepIndex < steps.length - 1 &&
                  creationState.status === 'idle' && (
                    <Button variant="ghost" onClick={handleSkip} disabled={isSubmitting}>
                      Skip
                    </Button>
                  )}

                {creationState.status === 'idle' && (
                  <Button
                    onClick={handleNext}
                    disabled={isSubmitting}
                    className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : currentStepIndex === steps.length - 1 ? (
                      'Create Tenant'
                    ) : (
                      'Next'
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cancel Confirmation Dialog */}
      <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Tenant Creation?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel? All entered data will be lost and cannot be
              recovered.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continue Editing</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelConfirm}
              className="bg-destructive hover:bg-destructive/90"
            >
              Yes, Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Tenant Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirmDialog} onOpenChange={setShowDeleteConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Tenant?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this tenant? This action will:
              <ul className="mt-2 space-y-1 text-sm">
                <li>• Permanently remove the tenant record</li>
                <li>• Delete any provisioned database and all data</li>
                <li>• Remove any created user accounts</li>
                <li>• Clean up all associated resources</li>
              </ul>
              <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
                <strong className="text-red-800">This action cannot be undone.</strong>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Keep Tenant</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Yes, Delete Tenant'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
