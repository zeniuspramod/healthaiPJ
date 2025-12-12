import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DeleteTenantConfirmationDialog } from '@/components/super-admin/delete-tenant-confirmation-dialog'
import { Tenant } from '@/lib/hooks/use-tenants'
import React from 'react'

describe('DeleteTenantConfirmationDialog Integration', () => {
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

  it('renders with real UI components without errors', () => {
    expect(() => {
      render(<DeleteTenantConfirmationDialog {...defaultProps} />)
    }).not.toThrow()
  })

  it('has proper TypeScript interface compliance', () => {
    // This test ensures the component accepts all required props
    const props: typeof defaultProps = {
      open: true,
      onOpenChange: vi.fn(),
      tenant: mockTenant,
      onConfirm: vi.fn().mockResolvedValue(undefined),
      isDeleting: false
    }

    expect(() => {
      render(<DeleteTenantConfirmationDialog {...props} />)
    }).not.toThrow()
  })

  it('handles null tenant gracefully', () => {
    expect(() => {
      render(<DeleteTenantConfirmationDialog {...defaultProps} tenant={null} />)
    }).not.toThrow()
  })

  it('handles loading state properly', () => {
    expect(() => {
      render(<DeleteTenantConfirmationDialog {...defaultProps} isDeleting={true} />)
    }).not.toThrow()
  })
})