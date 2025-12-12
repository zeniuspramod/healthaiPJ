/**
 * Example usage of DeleteTenantConfirmationDialog component
 * 
 * This file demonstrates how to integrate the delete confirmation dialog
 * into a tenant management page or component.
 */

import React, { useState } from 'react'
import { DeleteTenantConfirmationDialog } from './delete-tenant-confirmation-dialog'
import { Tenant } from '@/lib/hooks/use-tenants'
import { toast } from '@/components/ui/use-toast'

export function TenantActionsExample() {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Example tenant data
  const exampleTenant: Tenant = {
    id: 'tenant-123',
    name: 'Example Hospital',
    type: 'hospital',
    status: 'active',
    email: 'admin@example-hospital.com',
    phone: '+1-555-0123',
    maxUsers: 100,
    currentUserCount: 45,
    storageQuotaMB: 2000,
    apiRateLimit: 1000,
    trialEndsAt: null,
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z'
  }

  const handleDeleteClick = (tenant: Tenant) => {
    setSelectedTenant(tenant)
    setShowDeleteDialog(true)
  }

  const handleDeleteConfirm = async () => {
    if (!selectedTenant) return

    setIsDeleting(true)
    
    try {
      // Call the DELETE API endpoint
      const response = await fetch(`/api/tenants/${selectedTenant.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || 'Failed to delete tenant')
      }

      const result = await response.json()
      
      // Show success message
      toast({
        title: 'Tenant Deleted',
        description: `${selectedTenant.name} has been successfully deleted.`,
        variant: 'default',
      })

      // Close dialog and reset state
      setShowDeleteDialog(false)
      setSelectedTenant(null)
      
      // Refresh tenant list (implementation depends on your data fetching strategy)
      // For example: mutate('/api/tenants') if using SWR
      
    } catch (error) {
      console.error('Delete tenant error:', error)
      
      // Show error message
      toast({
        title: 'Delete Failed',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDialogClose = (open: boolean) => {
    if (!isDeleting) {
      setShowDeleteDialog(open)
      if (!open) {
        setSelectedTenant(null)
      }
    }
  }

  return (
    <div className="p-4">
      <h2 className="text-xl font-semibold mb-4">Tenant Actions Example</h2>
      
      {/* Example tenant card with delete action */}
      <div className="border rounded-lg p-4 mb-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-medium">{exampleTenant.name}</h3>
            <p className="text-sm text-muted-foreground">{exampleTenant.type}</p>
          </div>
          <button
            onClick={() => handleDeleteClick(exampleTenant)}
            className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700"
            disabled={isDeleting}
          >
            Delete
          </button>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      <DeleteTenantConfirmationDialog
        open={showDeleteDialog}
        onOpenChange={handleDialogClose}
        tenant={selectedTenant}
        onConfirm={handleDeleteConfirm}
        isDeleting={isDeleting}
      />
    </div>
  )
}

/**
 * Integration Notes:
 * 
 * 1. State Management:
 *    - Use showDeleteDialog to control dialog visibility
 *    - Use selectedTenant to pass the tenant being deleted
 *    - Use isDeleting to show loading state during API call
 * 
 * 2. Error Handling:
 *    - The component handles onConfirm errors gracefully
 *    - Parent component should show user-friendly error messages
 *    - Consider different error scenarios (network, validation, dependencies)
 * 
 * 3. Success Handling:
 *    - Show success notification to user
 *    - Refresh tenant list or remove deleted tenant from UI
 *    - Reset dialog state
 * 
 * 4. API Integration:
 *    - Uses existing DELETE /api/tenants/[id] endpoint
 *    - Handles comprehensive cleanup response
 *    - Supports detailed error messages from API
 * 
 * 5. Accessibility:
 *    - Dialog is keyboard navigable
 *    - Proper ARIA labels are included
 *    - Focus management is handled by AlertDialog
 */