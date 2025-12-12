import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DeleteTenantConfirmationDialog } from '@/components/super-admin/delete-tenant-confirmation-dialog'
import { Tenant } from '@/lib/hooks/use-tenants'
import React from 'react'

// Mock the UI components
vi.mock('@/components/ui/alert-dialog', () => ({
  AlertDialog: ({ children, open }: { children: React.ReactNode; open: boolean }) => 
    open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="alert-dialog-content">{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="alert-dialog-header">{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => 
    <h2 data-testid="alert-dialog-title">{children}</h2>,
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="alert-dialog-description">{children}</div>,
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => 
    <div data-testid="alert-dialog-footer">{children}</div>,
  AlertDialogCancel: ({ children, disabled, ...props }: any) => 
    <button data-testid="alert-dialog-cancel" disabled={disabled} {...props}>{children}</button>,
  AlertDialogAction: ({ children, disabled, onClick, ...props }: any) => 
    <button data-testid="alert-dialog-action" disabled={disabled} onClick={onClick} {...props}>{children}</button>,
}))

vi.mock('lucide-react', () => ({
  Loader2: ({ className }: { className?: string }) => 
    <div data-testid="loader" className={className}>Loading...</div>
}))

describe('DeleteTenantConfirmationDialog', () => {
  const mockTenant: Tenant = {
    id: 'test-tenant-id',
    name: 'Test Hospital',
    type: 'hospital',
    status: 'active',
    email: 'test@hospital.com',
    phone: '+1234567890',
    maxUsers: 100,
    currentUserCount: 25,
    storageQuotaMB: 1000,
    apiRateLimit: 1000,
    trialEndsAt: null,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z'
  }

  const defaultProps = {
    open: true,
    onOpenChange: vi.fn(),
    tenant: mockTenant,
    onConfirm: vi.fn(),
    isDeleting: false
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders dialog when open is true', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} />)
    
    expect(screen.getByTestId('alert-dialog')).toBeInTheDocument()
    expect(screen.getByTestId('alert-dialog-title')).toHaveTextContent('Delete Tenant?')
  })

  it('does not render dialog when open is false', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} open={false} />)
    
    expect(screen.queryByTestId('alert-dialog')).not.toBeInTheDocument()
  })

  it('returns null when tenant is null', () => {
    const { container } = render(
      <DeleteTenantConfirmationDialog {...defaultProps} tenant={null} />
    )
    
    expect(container.firstChild).toBeNull()
  })

  it('displays tenant name in confirmation message', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} />)
    
    const description = screen.getByTestId('alert-dialog-description')
    expect(description).toHaveTextContent('Test Hospital')
  })

  it('shows loading state when isDeleting is true', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} isDeleting={true} />)
    
    expect(screen.getByTestId('loader')).toBeInTheDocument()
    expect(screen.getByTestId('alert-dialog-action')).toHaveTextContent('Deleting...')
    expect(screen.getByTestId('alert-dialog-action')).toBeDisabled()
    expect(screen.getByTestId('alert-dialog-cancel')).toBeDisabled()
  })

  it('shows normal state when isDeleting is false', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} />)
    
    expect(screen.queryByTestId('loader')).not.toBeInTheDocument()
    expect(screen.getByTestId('alert-dialog-action')).toHaveTextContent('Yes, Delete Tenant')
    expect(screen.getByTestId('alert-dialog-action')).not.toBeDisabled()
    expect(screen.getByTestId('alert-dialog-cancel')).not.toBeDisabled()
  })

  it('calls onConfirm when confirm button is clicked', async () => {
    const mockOnConfirm = vi.fn().mockResolvedValue(undefined)
    
    render(<DeleteTenantConfirmationDialog {...defaultProps} onConfirm={mockOnConfirm} />)
    
    fireEvent.click(screen.getByTestId('alert-dialog-action'))
    
    await waitFor(() => {
      expect(mockOnConfirm).toHaveBeenCalledTimes(1)
    })
  })

  it('handles onConfirm errors gracefully', async () => {
    const mockOnConfirm = vi.fn().mockRejectedValue(new Error('Delete failed'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    
    render(<DeleteTenantConfirmationDialog {...defaultProps} onConfirm={mockOnConfirm} />)
    
    fireEvent.click(screen.getByTestId('alert-dialog-action'))
    
    await waitFor(() => {
      expect(mockOnConfirm).toHaveBeenCalledTimes(1)
      expect(consoleSpy).toHaveBeenCalledWith('Delete confirmation error:', expect.any(Error))
    })
    
    consoleSpy.mockRestore()
  })

  it('includes all expected warning items in description', () => {
    render(<DeleteTenantConfirmationDialog {...defaultProps} />)
    
    const description = screen.getByTestId('alert-dialog-description')
    expect(description).toHaveTextContent('Permanently remove the tenant record')
    expect(description).toHaveTextContent('Delete any provisioned database and all data')
    expect(description).toHaveTextContent('Remove any created user accounts')
    expect(description).toHaveTextContent('Cancel active subscriptions')
    expect(description).toHaveTextContent('Remove specialty and integration assignments')
    expect(description).toHaveTextContent('Clean up all associated resources')
    expect(description).toHaveTextContent('This action cannot be undone.')
  })
})