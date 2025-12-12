import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import TenantsPage from '@/app/tenants/page'
import React from 'react'

// Mock the hooks and components
vi.mock('@/lib/hooks', () => ({
  useTenants: vi.fn(() => ({
    tenants: [
      {
        id: 'tenant-1',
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
    ],
    total: 1,
    page: 1,
    pageSize: 10,
    totalPages: 1,
    isLoading: false,
    isError: false,
    error: null,
    mutate: vi.fn(),
  }))
}))

vi.mock('@/lib/with-super-admin-page', () => ({
  withSuperAdminPage: (Component: any) => Component
}))

vi.mock('@/components/super-admin-layout', () => ({
  SuperAdminLayout: ({ children }: { children: React.ReactNode }) => <div data-testid="super-admin-layout">{children}</div>
}))

vi.mock('@/components/super-admin/create-tenant-wizard-dialog', () => ({
  CreateTenantWizardDialog: ({ open }: { open: boolean }) => 
    open ? <div data-testid="create-tenant-dialog">Create Tenant Dialog</div> : null
}))

vi.mock('@/components/super-admin/delete-tenant-confirmation-dialog', () => ({
  DeleteTenantConfirmationDialog: ({ open, tenant }: { open: boolean; tenant: any }) => 
    open ? <div data-testid="delete-tenant-dialog">Delete {tenant?.name} Dialog</div> : null
}))

vi.mock('@/components/ui', () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => 
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>,
  Input: ({ value, onChange, ...props }: any) => 
    <input value={value} onChange={onChange} {...props} />,
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div data-testid="card-content">{children}</div>,
  CardHeader: ({ children }: any) => <div data-testid="card-header">{children}</div>,
  CardTitle: ({ children }: any) => <h2 data-testid="card-title">{children}</h2>,
  Table: ({ children }: any) => <table data-testid="table">{children}</table>,
  TableBody: ({ children }: any) => <tbody data-testid="table-body">{children}</tbody>,
  TableCell: ({ children, className }: any) => <td className={className} data-testid="table-cell">{children}</td>,
  TableHead: ({ children }: any) => <th data-testid="table-head">{children}</th>,
  TableHeader: ({ children }: any) => <thead data-testid="table-header">{children}</thead>,
  TableRow: ({ children }: any) => <tr data-testid="table-row">{children}</tr>,
  Select: ({ children, value, onValueChange }: any) => 
    <select value={value} onChange={(e) => onValueChange(e.target.value)} data-testid="select">{children}</select>,
  SelectContent: ({ children }: any) => <div data-testid="select-content">{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value} data-testid="select-item">{children}</option>,
  SelectTrigger: ({ children }: any) => <div data-testid="select-trigger">{children}</div>,
  SelectValue: ({ placeholder }: any) => <span data-testid="select-value">{placeholder}</span>,
  Badge: ({ children, className }: any) => <span className={className} data-testid="badge">{children}</span>,
  Tooltip: ({ children }: any) => <div data-testid="tooltip">{children}</div>,
  TooltipContent: ({ children }: any) => <div data-testid="tooltip-content">{children}</div>,
  TooltipProvider: ({ children }: any) => <div data-testid="tooltip-provider">{children}</div>,
  TooltipTrigger: ({ children, asChild }: any) => <div data-testid="tooltip-trigger">{children}</div>,
  useToast: () => ({
    toast: vi.fn()
  })
}))

vi.mock('lucide-react', () => ({
  Plus: () => <div data-testid="plus-icon">Plus</div>,
  Search: () => <div data-testid="search-icon">Search</div>,
  Loader2: () => <div data-testid="loader-icon">Loading</div>,
  Building2: () => <div data-testid="building-icon">Building</div>,
  Users: () => <div data-testid="users-icon">Users</div>,
  Calendar: () => <div data-testid="calendar-icon">Calendar</div>,
  Eye: () => <div data-testid="eye-icon">Eye</div>,
  Trash2: () => <div data-testid="trash-icon">Trash</div>,
}))

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => 
    <a href={href} data-testid="link">{children}</a>
}))

vi.mock('date-fns', () => ({
  format: (date: any, formatStr: string) => '2024-01-01'
}))

describe('TenantsPage Actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders action icons for each tenant', () => {
    render(<TenantsPage />)
    
    // Check that both action icons are present
    expect(screen.getByTestId('eye-icon')).toBeInTheDocument()
    expect(screen.getByTestId('trash-icon')).toBeInTheDocument()
  })

  it('shows tooltips for action icons', () => {
    render(<TenantsPage />)
    
    // Check that tooltip providers and content are present
    expect(screen.getAllByTestId('tooltip-provider')).toHaveLength(2)
    expect(screen.getByText('View Details')).toBeInTheDocument()
    expect(screen.getByText('Delete Tenant')).toBeInTheDocument()
  })

  it('opens delete dialog when trash icon is clicked', async () => {
    render(<TenantsPage />)
    
    // Find and click the delete button (trash icon)
    const deleteButtons = screen.getAllByRole('button')
    const deleteButton = deleteButtons.find(button => 
      button.querySelector('[data-testid="trash-icon"]')
    )
    
    expect(deleteButton).toBeDefined()
    
    if (deleteButton) {
      fireEvent.click(deleteButton)
      
      await waitFor(() => {
        expect(screen.getByTestId('delete-tenant-dialog')).toBeInTheDocument()
        expect(screen.getByText('Delete Test Hospital Dialog')).toBeInTheDocument()
      })
    }
  })

  it('has proper link for view details action', () => {
    render(<TenantsPage />)
    
    const link = screen.getByTestId('link')
    expect(link).toHaveAttribute('href', '/tenants/tenant-1')
  })

  it('displays tenant information correctly', () => {
    render(<TenantsPage />)
    
    expect(screen.getByText('Test Hospital')).toBeInTheDocument()
    expect(screen.getByText('test@hospital.com')).toBeInTheDocument()
    
    // Check for the hospital badge specifically (not the filter option)
    const badges = screen.getAllByTestId('badge')
    const hospitalBadge = badges.find(badge => badge.textContent === 'Hospital')
    expect(hospitalBadge).toBeInTheDocument()
    
    const activeBadge = badges.find(badge => badge.textContent === 'Active')
    expect(activeBadge).toBeInTheDocument()
  })
})