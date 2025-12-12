import { render, screen, fireEvent } from '@testing-library/react'
import { vi } from 'vitest'
import { Pagination } from '../pagination'

describe('Pagination Component', () => {
  const defaultProps = {
    currentPage: 1,
    totalPages: 5,
    pageSize: 10,
    pageSizeOptions: [10, 25, 50, 100],
    total: 50,
    itemName: 'items',
    onPageChange: vi.fn(),
    onPageSizeChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders pagination controls correctly', () => {
    render(<Pagination {...defaultProps} />)
    
    expect(screen.getByText('Showing 1 to 10 of 50 items')).toBeInTheDocument()
    expect(screen.getByText('Page 1 of 5')).toBeInTheDocument()
    expect(screen.getByLabelText('Go to first page')).toBeDisabled()
    expect(screen.getByLabelText('Go to previous page')).toBeDisabled()
    expect(screen.getByLabelText('Go to next page')).toBeEnabled()
    expect(screen.getByLabelText('Go to last page')).toBeEnabled()
  })

  it('disables next/last buttons on last page', () => {
    render(<Pagination {...defaultProps} currentPage={5} />)
    
    expect(screen.getByLabelText('Go to next page')).toBeDisabled()
    expect(screen.getByLabelText('Go to last page')).toBeDisabled()
    expect(screen.getByLabelText('Go to first page')).toBeEnabled()
    expect(screen.getByLabelText('Go to previous page')).toBeEnabled()
  })

  it('calls onPageChange when navigation buttons are clicked', () => {
    render(<Pagination {...defaultProps} currentPage={3} />)
    
    fireEvent.click(screen.getByLabelText('Go to first page'))
    expect(defaultProps.onPageChange).toHaveBeenCalledWith(1)
    
    fireEvent.click(screen.getByLabelText('Go to previous page'))
    expect(defaultProps.onPageChange).toHaveBeenCalledWith(2)
    
    fireEvent.click(screen.getByLabelText('Go to next page'))
    expect(defaultProps.onPageChange).toHaveBeenCalledWith(4)
    
    fireEvent.click(screen.getByLabelText('Go to last page'))
    expect(defaultProps.onPageChange).toHaveBeenCalledWith(5)
  })

  it('does not render when totalPages is 1 or less', () => {
    const { container } = render(<Pagination {...defaultProps} totalPages={1} />)
    expect(container.firstChild).toBeNull()
  })

  it('does not render when total is 0', () => {
    const { container } = render(<Pagination {...defaultProps} total={0} />)
    expect(container.firstChild).toBeNull()
  })

  it('disables all controls when loading', () => {
    render(<Pagination {...defaultProps} isLoading={true} />)
    
    expect(screen.getByLabelText('Go to first page')).toBeDisabled()
    expect(screen.getByLabelText('Go to previous page')).toBeDisabled()
    expect(screen.getByLabelText('Go to next page')).toBeDisabled()
    expect(screen.getByLabelText('Go to last page')).toBeDisabled()
  })
})