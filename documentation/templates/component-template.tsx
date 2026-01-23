/**
 * React Component Template
 * 
 * MANDATORY: All React components MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Use shared UI components from @healthai/ui package
 * 3. Do NOT create custom UI components (use shadcn/ui from shared package)
 * 4. Do NOT duplicate UI logic
 * 5. Keep components focused (single responsibility)
 * 6. Use TypeScript strict mode
 * 7. Follow React best practices
 */

'use client'

import { useState, useEffect } from 'react'
// MANDATORY: Import UI components from shared package
import { Button, Card, Input, Label } from '@healthai/ui'
// MANDATORY: Import icons from shared package
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Component props interface
 * Define ALL props with proper types
 */
interface [ComponentName]Props {
  // Required props
  // [propName]: [type]
  
  // Optional props
  // [propName]?: [type]
  
  // Callback props
  // on[Action]?: (data: [type]) => void
  
  // Example:
  // userId: string
  // isOpen?: boolean
  // onClose?: () => void
  // onSubmit?: (data: FormData) => Promise<void>
}

/**
 * Component state interface (if using complex state)
 */
interface [ComponentName]State {
  // [stateName]: [type]
}

/**
 * Form data interface (if form component)
 */
interface [FormName]Data {
  // [fieldName]: [type]
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * [ComponentName] Component
 * 
 * Purpose: [WHAT_THIS_COMPONENT_DOES]
 * 
 * Features:
 * - [FEATURE_1]
 * - [FEATURE_2]
 * - [FEATURE_3]
 * 
 * Usage:
 * ```tsx
 * <[ComponentName]
 *   [prop]={value}
 *   on[Action]={handler}
 * />
 * ```
 */
export function [ComponentName]({
  // Destructure props with defaults
  // [propName],
  // [optionalProp] = [defaultValue],
  // on[Action],
}: [ComponentName]Props) {
  
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================
  
  // UI state
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  // Form state (if applicable)
  // const [formData, setFormData] = useState<[FormName]Data>({
  //   [field]: [initialValue]
  // })
  
  // Component-specific state
  // const [state, setState] = useState<[type]>([initialValue])
  
  // ==========================================================================
  // SECTION 4: SIDE EFFECTS (If Needed)
  // ==========================================================================
  
  /**
   * Effect: [DESCRIBE_WHAT_THIS_EFFECT_DOES]
   * Runs: [WHEN_IT_RUNS]
   */
  useEffect(() => {
    // Effect logic
    
    // Cleanup (if needed)
    return () => {
      // Cleanup logic
    }
  }, [/* dependencies */])
  
  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================
  
  /**
   * Handle [action]
   * 
   * @param [param] - [description]
   */
  const handle[Action] = async ([params]) => {
    try {
      setIsLoading(true)
      setError(null)
      
      // Validation (if needed)
      // if (!validate[Data]([data])) {
      //   setError('Validation error message')
      //   return
      // }
      
      // API call or business logic
      // const result = await [apiCall]([data])
      
      // Success handling
      setSuccess(true)
      // on[Action]?.(result)
      
    } catch (err) {
      // Error handling
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setError(errorMessage)
      console.error('[ComponentName] error:', err)
      
    } finally {
      setIsLoading(false)
    }
  }
  
  /**
   * Handle form field change
   */
  const handleFieldChange = (field: keyof [FormName]Data, value: any) => {
    // setFormData(prev => ({ ...prev, [field]: value }))
  }
  
  /**
   * Handle form reset
   */
  const handleReset = () => {
    // setFormData([initialState])
    setError(null)
    setSuccess(false)
  }
  
  // ==========================================================================
  // SECTION 6: HELPER FUNCTIONS (Private)
  // ==========================================================================
  
  /**
   * [Helper function description]
   */
  const [helperFunction] = ([params]) => {
    // Helper logic
  }
  
  // ==========================================================================
  // SECTION 7: RENDER LOGIC (Required)
  // ==========================================================================
  
  // Early returns for loading/error states
  // if (isLoading) {
  //   return (
  //     <div className="flex items-center justify-center p-4">
  //       <Loader2 className="h-6 w-6 animate-spin" />
  //       <span className="ml-2">Loading...</span>
  //     </div>
  //   )
  // }
  
  return (
    <Card className="[TAILWIND_CLASSES]">
      {/* Header Section */}
      <div className="[HEADER_CLASSES]">
        <h2 className="text-lg font-semibold">[Component Title]</h2>
        {/* Additional header content */}
      </div>
      
      {/* Error Display */}
      {error && (
        <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
          <XCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
      
      {/* Success Display */}
      {success && (
        <div className="flex items-center gap-2 p-4 bg-green-50 border border-green-200 rounded-md">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <p className="text-sm text-green-700">[Success message]</p>
        </div>
      )}
      
      {/* Main Content */}
      <div className="[CONTENT_CLASSES]">
        {/* Form fields or content */}
        
        {/* Example: Form Field */}
        {/* <div className="space-y-2">
          <Label htmlFor="[field-id]">[Field Label]</Label>
          <Input
            id="[field-id]"
            type="[type]"
            value={formData.[field]}
            onChange={(e) => handleFieldChange('[field]', e.target.value)}
            placeholder="[placeholder]"
            disabled={isLoading}
          />
        </div> */}
      </div>
      
      {/* Footer/Actions */}
      <div className="flex justify-end gap-2 p-4 border-t">
        <Button
          variant="outline"
          onClick={handleReset}
          disabled={isLoading}
        >
          Cancel
        </Button>
        
        <Button
          onClick={handle[Action]}
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          [Action Label]
        </Button>
      </div>
    </Card>
  )
}

// ============================================================================
// SECTION 8: EXPORT (Required)
// ============================================================================

export default [ComponentName]

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Type definitions complete
// [ ] Section 2: Component definition complete
// [ ] Section 3: State management implemented
// [ ] Section 4: Side effects (if needed)
// [ ] Section 5: Event handlers implemented
// [ ] Section 6: Helper functions (if needed)
// [ ] Section 7: Render logic complete
// [ ] Section 8: Export statement
// [ ] Uses @healthai/ui components
// [ ] No custom UI components
// [ ] TypeScript strict mode
// [ ] Proper error handling
// [ ] Loading states
// [ ] Accessibility (labels, aria-*)
// [ ] Responsive design (Tailwind)

// ============================================================================
// PACKAGE RULES (CRITICAL)
// ============================================================================
// MANDATORY: Import UI components from @healthai/ui
// ✅ import { Button, Card, Input } from '@healthai/ui'
// ❌ import { Button } from './components/ui/button'
// ❌ import Button from './Button'
//
// MANDATORY: Use shadcn/ui components from shared package
// ✅ All UI components in @healthai/ui
// ❌ Creating custom Button, Input, Card, etc.
//
// MANDATORY: Import icons from lucide-react
// ✅ import { Icon } from 'lucide-react'
// ❌ Custom icon components

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: Patient Registration Form

'use client'

import { useState } from 'react'
import { Button, Card, Input, Label, Select } from '@healthai/ui'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

interface PatientRegistrationFormProps {
  onSuccess?: (patientId: string) => void
  onCancel?: () => void
}

interface PatientFormData {
  firstName: string
  lastName: string
  phone: string
  email: string
  dateOfBirth: string
  gender: string
}

export function PatientRegistrationForm({
  onSuccess,
  onCancel
}: PatientRegistrationFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState<PatientFormData>({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: ''
  })

  const handleSubmit = async () => {
    try {
      setIsLoading(true)
      setError(null)

      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        throw new Error('Failed to register patient')
      }

      const { id } = await response.json()
      onSuccess?.(id)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleFieldChange = (field: keyof PatientFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  return (
    <Card className="w-full max-w-2xl">
      <div className="p-6 border-b">
        <h2 className="text-lg font-semibold">Register New Patient</h2>
      </div>

      {error && (
        <div className="flex items-center gap-2 m-6 p-4 bg-red-50 border border-red-200 rounded-md">
          <XCircle className="h-5 w-5 text-red-500" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="firstName">First Name</Label>
            <Input
              id="firstName"
              value={formData.firstName}
              onChange={(e) => handleFieldChange('firstName', e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName">Last Name</Label>
            <Input
              id="lastName"
              value={formData.lastName}
              onChange={(e) => handleFieldChange('lastName', e.target.value)}
              disabled={isLoading}
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => handleFieldChange('phone', e.target.value)}
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 p-6 border-t">
        <Button variant="outline" onClick={onCancel} disabled={isLoading}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Register Patient
        </Button>
      </div>
    </Card>
  )
}
*/
