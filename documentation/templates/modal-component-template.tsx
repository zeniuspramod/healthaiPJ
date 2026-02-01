/**
 * Modal/Dialog Component Template
 * 
 * MANDATORY: All modal/dialog components MUST follow this structure
 * 
 * KEY REQUIREMENTS:
 * 1. MUST use useConditionalFetch hook for data fetching
 * 2. MUST fetch only when modal is open
 * 3. MUST cache data between opens
 * 4. MUST handle loading and error states
 * 
 * AI AGENT RULES:
 * 1. Copy this template for all modal/dialog components
 * 2. Use useConditionalFetch hook from '@/lib/hooks/use-conditional-fetch'
 * 3. Fetch data based on open prop
 * 4. Use Dialog component from @healthai/ui
 */

'use client'

import { useConditionalFetch } from '@/lib/hooks/use-conditional-fetch'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Button,
  Input,
  Label
} from '@healthai/ui'
import { Loader2, AlertCircle } from 'lucide-react'
import { useState } from 'react'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Data type returned from API
 */
interface [DataType] {
  id: string
  // Add other fields
}

/**
 * Component props interface
 */
interface [ComponentName]Props {
  /**
   * Whether the modal is open
   */
  open: boolean
  
  /**
   * Callback when modal should close
   */
  onOpenChange: (open: boolean) => void
  
  /**
   * ID of item to fetch (if editing)
   */
  itemId?: string
  
  /**
   * Callback on successful save
   */
  onSave?: () => void
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * [ComponentName] Modal Component
 * 
 * Purpose: [WHAT_THIS_MODAL_DOES]
 * 
 * Features:
 * - Only fetches data when modal is open
 * - Caches data between opens
 * - Handles loading and error states
 * 
 * Usage:
 * ```tsx
 * <[ComponentName]
 *   open={isOpen}
 *   onOpenChange={setIsOpen}
 *   itemId={selectedId}
 *   onSave={handleSave}
 * />
 * ```
 */
export function [ComponentName]({
  open,
  onOpenChange,
  itemId,
  onSave
}: [ComponentName]Props) {
  
  // ==========================================================================
  // SECTION 3: STATE MANAGEMENT (Required)
  // ==========================================================================
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  
  // ==========================================================================
  // SECTION 4: DATA FETCHING (Required for Modals with Data)
  // ==========================================================================
  
  /**
   * Fetch data using useConditionalFetch hook
   * - Only fetches when modal is open AND itemId exists
   * - Caches data automatically
   * - Handles loading and error states
   */
  const { data, isLoading, error, refetch, clearCache } = useConditionalFetch<[DataType]>(
    itemId ? `/api/[endpoint]/${itemId}` : '',
    open && !!itemId // Only fetch when open and itemId exists
  )
  
  // ==========================================================================
  // SECTION 5: EVENT HANDLERS (Required)
  // ==========================================================================
  
  /**
   * Handle form submission
   */
  const handleSubmit = async () => {
    try {
      setIsSubmitting(true)
      setSubmitError(null)
      
      // API call
      const response = await fetch('/api/[endpoint]', {
        method: itemId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // Form data
        })
      })
      
      if (!response.ok) {
        throw new Error('Failed to save')
      }
      
      // Success
      onSave?.()
      onOpenChange(false)
      clearCache() // Clear cache for next open
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred'
      setSubmitError(errorMessage)
      console.error('[ComponentName] error:', err)
      
    } finally {
      setIsSubmitting(false)
    }
  }
  
  /**
   * Handle modal close
   */
  const handleClose = () => {
    if (isSubmitting) return // Prevent closing while submitting
    onOpenChange(false)
    setSubmitError(null)
  }
  
  // ==========================================================================
  // SECTION 6: RENDER LOGIC (Required)
  // ==========================================================================
  
  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {itemId ? 'Edit [Item]' : 'Add New [Item]'}
          </DialogTitle>
        </DialogHeader>
        
        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading...</span>
          </div>
        )}
        
        {/* Error State (Fetch Error) */}
        {error && (
          <div className="flex flex-col items-center justify-center p-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <div className="text-center">
              <p className="text-sm font-medium text-destructive">Error loading data</p>
              <p className="text-xs text-muted-foreground mt-1">{error.message}</p>
            </div>
            <Button onClick={refetch} variant="outline" size="sm">
              Try Again
            </Button>
          </div>
        )}
        
        {/* Form Content (Only show when not loading and no fetch error) */}
        {!isLoading && !error && (
          <>
            {/* Submit Error Display */}
            {submitError && (
              <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-md">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-sm text-red-700">{submitError}</p>
              </div>
            )}
            
            {/* Form Fields */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="field1">Field 1</Label>
                <Input
                  id="field1"
                  placeholder="Enter value"
                  disabled={isSubmitting}
                />
              </div>
              
              {/* Add more form fields */}
            </div>
            
            {/* Footer with Actions */}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              
              <Button
                onClick={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {itemId ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// SECTION 7: EXPORT (Required)
// ============================================================================

export default [ComponentName]

// ============================================================================
// MODAL COMPONENT CHECKLIST
// ============================================================================
// [ ] useConditionalFetch hook used for data fetching
// [ ] Fetches only when open is true
// [ ] Caches data between opens
// [ ] Loading state handled
// [ ] Error state handled (fetch error)
// [ ] Submit error handled separately
// [ ] Prevents closing while submitting
// [ ] Clears cache on successful save
// [ ] Uses @healthai/ui Dialog components
// [ ] TypeScript strict mode
// [ ] Proper error handling

// ============================================================================
// PERFORMANCE NOTES
// ============================================================================
/*
BEFORE (Inefficient):
- Fetches data every time modal opens
- No caching between opens
- Multiple opens = multiple API calls
- Result: 5 opens = 5 API calls

AFTER (Optimized):
- Fetches data only on first open
- Caches data between opens
- Subsequent opens use cached data
- Result: 5 opens = 1 API call (80% reduction)

EXAMPLE METRICS:
- API calls reduced: 5 → 1 (80% reduction)
- Modal open time: Instant (cached)
- Network traffic: Reduced by 80%
*/

// ============================================================================
// USAGE EXAMPLE
// ============================================================================
/*
'use client'

import { useState } from 'react'
import { Button } from '@healthai/ui'
import { [ComponentName] } from './[component-name]'

export function ParentComponent() {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | undefined>()

  const handleEdit = (id: string) => {
    setSelectedId(id)
    setIsOpen(true)
  }

  const handleAdd = () => {
    setSelectedId(undefined)
    setIsOpen(true)
  }

  const handleSave = () => {
    // Refresh list or update state
    console.log('Saved successfully')
  }

  return (
    <>
      <Button onClick={handleAdd}>Add New</Button>
      
      <[ComponentName]
        open={isOpen}
        onOpenChange={setIsOpen}
        itemId={selectedId}
        onSave={handleSave}
      />
    </>
  )
}
*/
