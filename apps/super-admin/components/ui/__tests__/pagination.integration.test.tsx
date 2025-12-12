import { render, screen } from '@testing-library/react'
import { Pagination } from '../pagination'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { describe } from 'zod'

describe('Pagination Integration', () => {
  it('integrates with existing UI components without errors', () => {
    const props = {
      currentPage: 2,
      totalPages: 10,
      pageSize: 25,
      pageSizeOptions: [10, 25, 50, 100],
      total: 250,
      itemName: 'tenants',
      onPageChange: () => {},
      onPageSizeChange: () => {},
    }

    render(<Pagination {...props} />)
    
    // Verify the component renders with proper styling
    expect(screen.getByText('Showing 26 to 50 of 250 tenants')).toBeInTheDocument()
    expect(screen.getByText('Page 2 of 10')).toBeInTheDocument()
    
    // Verify navigation controls are present
    expect(screen.getByLabelText('Go to first page')).toBeInTheDocument()
    expect(screen.getByLabelText('Go to previous page')).toBeInTheDocument()
    expect(screen.getByLabelText('Go to next page')).toBeInTheDocument()
    expect(screen.getByLabelText('Go to last page')).toBeInTheDocument()
    
    // Verify page size selector is present
    expect(screen.getByText('25')).toBeInTheDocument()
    expect(screen.getByText('Show')).toBeInTheDocument()
    expect(screen.getByText('per page')).toBeInTheDocument()
  })

  it('matches the design system styling', () => {
    const props = {
      currentPage: 1,
      totalPages: 5,
      pageSize: 10,
      pageSizeOptions: [10, 25, 50],
      total: 50,
      itemName: 'items',
      onPageChange: () => {},
      onPageSizeChange: () => {},
    }

    const { container } = render(<Pagination {...props} />)
    
    // Verify the component has proper styling classes
    const paginationContainer = container.firstChild as HTMLElement
    expect(paginationContainer).toHaveClass('flex', 'items-center', 'justify-between')
    expect(paginationContainer).toHaveClass('px-2', 'py-4', 'border-t', 'bg-background')
  })
})