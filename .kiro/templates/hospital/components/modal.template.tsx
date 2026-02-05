/**
 * Hospital Portal - Modal Component Template
 *
 * PURPOSE: Dialog with conditional data fetching
 * Handles view/edit modes with caching
 *
 * PRINCIPLES:
 * - Conditional Fetch: Only fetch when open
 * - Caching: Reuse data between opens
 * - Accessibility: Focus management, ARIA
 * - Loading States: Skeleton while fetching
 *
 * FILE NAMING: {domain}-modal.tsx
 * LOCATION: apps/hospital/components/{domain}/{domain}-modal.tsx
 * MAX LINES: 200
 */

'use client'

import { useState, useEffect } from 'react'
import useSWR from 'swr'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Skeleton,
} from '@healthai/ui'
import { Loader2, AlertCircle } from 'lucide-react'

// ============================================================================
// SECTION 1: TYPES
// ============================================================================

interface _Domain_ModalProps {
  /** Whether the modal is open */
  open: boolean
  /** Callback when modal should close */
  onOpenChange: (open: boolean) => void
  /** ID of item to view/edit (undefined for create) */
  id?: string
  /** Mode: view, edit, or create */
  mode?: 'view' | 'edit' | 'create'
  /** Callback on successful save */
  onSuccess?: () => void
}

// ============================================================================
// SECTION 2: FETCHER
// ============================================================================

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Failed to fetch')
  const result = await res.json()
  return result.data
}

// ============================================================================
// SECTION 3: COMPONENT
// ============================================================================

export function _Domain_Modal({
  open,
  onOpenChange,
  id,
  mode = 'view',
  onSuccess,
}: _Domain_ModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Fetch data only when modal is open and id exists
  const { data, error, isLoading, mutate } = useSWR(
    open && id ? `/api/v1/[domain]/${id}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000,
    }
  )

  // Reset error when modal opens
  useEffect(() => {
    if (open) {
      setSubmitError(null)
    }
  }, [open])

  // ==========================================================================
  // HANDLERS
  // ==========================================================================

  const handleClose = () => {
    if (isSubmitting) return
    onOpenChange(false)
  }

  const handleSave = async () => {
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      const url = id ? `/api/v1/[domain]/${id}` : '/api/v1/[domain]'
      const method = id ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Form data
        }),
      })

      if (!response.ok) {
        const result = await response.json()
        throw new Error(result.error?.message || 'Failed to save')
      }

      // Revalidate data
      mutate()

      // Callback
      onSuccess?.()
      onOpenChange(false)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  // ==========================================================================
  // RENDER
  // ==========================================================================

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create'
              ? 'Add New [Domain]'
              : mode === 'edit'
              ? 'Edit [Domain]'
              : '[Domain] Details'}
          </DialogTitle>
        </DialogHeader>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-4 py-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm text-muted-foreground">Failed to load data</p>
            <Button onClick={() => mutate()} variant="outline" size="sm">
              Try Again
            </Button>
          </div>
        )}

        {/* Content */}
        {!isLoading && !error && (
          <>
            {/* Submit Error */}
            {submitError && (
              <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive/20 rounded-md">
                <AlertCircle className="h-5 w-5 text-destructive" />
                <p className="text-sm text-destructive">{submitError}</p>
              </div>
            )}

            {/* Modal Content */}
            <div className="space-y-4 py-4">
              {mode === 'view' ? (
                // View Mode - Display data
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="font-medium">{data?.name || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{data?.phone || '-'}</p>
                  </div>
                  {/* Add more fields */}
                </div>
              ) : (
                // Edit/Create Mode - Form fields
                <div className="space-y-4">
                  {/* Add form fields here */}
                  <p className="text-muted-foreground">Form fields go here</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <DialogFooter>
              <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
                {mode === 'view' ? 'Close' : 'Cancel'}
              </Button>
              {mode !== 'view' && (
                <Button onClick={handleSave} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  {mode === 'create' ? 'Create' : 'Save'}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [domain] with actual domain name
[ ] Replace [Domain] with actual domain in PascalCase
[ ] Update API URL
[ ] Add actual form fields for edit/create mode
[ ] Add actual display fields for view mode
[ ] Import actual types
[ ] Keep file under 200 lines
*/
