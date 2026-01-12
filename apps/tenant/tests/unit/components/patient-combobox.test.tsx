/**
 * Unit tests for Patient Combobox Component
 * 
 * Tests the patient selection combobox functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PatientCombobox } from '../../../components/patient-combobox'

// Mock the platform services
vi.mock('@healthai/services', () => ({
  validateSession: vi.fn(),
}))

// Mock SWR for data fetching
vi.mock('swr', () => ({
  default: vi.fn(),
}))

// Mock the UI components
vi.mock('@healthai/ui', () => ({
  Button: ({ children, ...props }: any) => <button {...props}>{children}</button>,
  Command: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: ({ ...props }: any) => <input {...props} />,
  CommandItem: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CommandList: ({ children }: any) => <div>{children}</div>,
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}))

// Mock Lucide React icons
vi.mock('lucide-react', () => ({
  Check: () => <span>✓</span>,
  ChevronsUpDown: () => <span>↕</span>,
}))

describe('PatientCombobox', () => {
  const mockPatients = [
    {
      id: 'patient-1',
      firstName: 'John',
      lastName: 'Doe',
      mrn: 'HSP-000001',
      email: 'john.doe@example.com',
    },
    {
      id: 'patient-2',
      firstName: 'Jane',
      lastName: 'Smith',
      mrn: 'HSP-000002',
      email: 'jane.smith@example.com',
    },
  ]

  const mockOnSelect = vi.fn()

  beforeEach(async () => {
    vi.clearAllMocks()
    
    // Mock SWR to return test data
    const swr = await import('swr')
    vi.mocked(swr.default).mockReturnValue({
      data: mockPatients,
      error: null,
      isLoading: false,
      mutate: vi.fn(),
    } as any)
  })

  it('should render patient combobox with placeholder', () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    expect(screen.getByText('Select patient...')).toBeInTheDocument()
  })

  it('should display patients when opened', async () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    // Open the combobox
    const trigger = screen.getByText('Select patient...')
    fireEvent.click(trigger)
    
    await waitFor(() => {
      expect(screen.getByText('John Doe (HSP-000001)')).toBeInTheDocument()
      expect(screen.getByText('Jane Smith (HSP-000002)')).toBeInTheDocument()
    })
  })

  it('should call onSelect when patient is selected', async () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    // Open the combobox
    const trigger = screen.getByText('Select patient...')
    fireEvent.click(trigger)
    
    await waitFor(() => {
      const patientOption = screen.getByText('John Doe (HSP-000001)')
      fireEvent.click(patientOption)
    })
    
    expect(mockOnSelect).toHaveBeenCalledWith(mockPatients[0])
  })

  it('should filter patients based on search input', async () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    // Open the combobox
    const trigger = screen.getByText('Select patient...')
    fireEvent.click(trigger)
    
    // Search for "Jane"
    const searchInput = screen.getByRole('textbox')
    fireEvent.change(searchInput, { target: { value: 'Jane' } })
    
    await waitFor(() => {
      expect(screen.getByText('Jane Smith (HSP-000002)')).toBeInTheDocument()
      expect(screen.queryByText('John Doe (HSP-000001)')).not.toBeInTheDocument()
    })
  })

  it('should show loading state when data is loading', () => {
    const swr = require('swr')
    vi.mocked(swr.default).mockReturnValue({
      data: undefined,
      error: null,
      isLoading: true,
      mutate: vi.fn(),
    })

    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    expect(screen.getByText('Loading patients...')).toBeInTheDocument()
  })

  it('should show error state when data loading fails', () => {
    const swr = require('swr')
    vi.mocked(swr.default).mockReturnValue({
      data: undefined,
      error: new Error('Failed to load'),
      isLoading: false,
      mutate: vi.fn(),
    })

    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    expect(screen.getByText('Error loading patients')).toBeInTheDocument()
  })

  it('should show empty state when no patients found', () => {
    const swr = require('swr')
    vi.mocked(swr.default).mockReturnValue({
      data: [],
      error: null,
      isLoading: false,
      mutate: vi.fn(),
    })

    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    // Open the combobox
    const trigger = screen.getByText('Select patient...')
    fireEvent.click(trigger)
    
    expect(screen.getByText('No patients found')).toBeInTheDocument()
  })

  it('should display selected patient when value is provided', () => {
    render(
      <PatientCombobox 
        onSelect={mockOnSelect} 
        value={mockPatients[0]} 
      />
    )
    
    expect(screen.getByText('John Doe (HSP-000001)')).toBeInTheDocument()
  })

  it('should handle keyboard navigation', async () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    // Open with keyboard
    const trigger = screen.getByText('Select patient...')
    fireEvent.keyDown(trigger, { key: 'Enter' })
    
    await waitFor(() => {
      expect(screen.getByText('John Doe (HSP-000001)')).toBeInTheDocument()
    })
    
    // Navigate with arrow keys
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' })
    fireEvent.keyDown(document.activeElement!, { key: 'Enter' })
    
    expect(mockOnSelect).toHaveBeenCalled()
  })

  it('should be accessible with proper ARIA attributes', () => {
    render(<PatientCombobox onSelect={mockOnSelect} />)
    
    const combobox = screen.getByRole('combobox')
    expect(combobox).toHaveAttribute('aria-expanded', 'false')
    expect(combobox).toHaveAttribute('aria-haspopup', 'listbox')
  })
})