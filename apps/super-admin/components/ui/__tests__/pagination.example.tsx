import React, { useState } from 'react'
import { Pagination } from '../pagination'

// Example usage of the Pagination component
export function PaginationExample() {
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  
  // Mock data
  const totalItems = 150
  const totalPages = Math.ceil(totalItems / pageSize)
  
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    console.log('Page changed to:', page)
  }
  
  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setCurrentPage(1) // Reset to first page when page size changes
    console.log('Page size changed to:', newPageSize)
  }
  
  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">Pagination Component Example</h2>
      
      {/* Mock table content */}
      <div className="border rounded-lg mb-4">
        <div className="p-4 border-b bg-gray-50">
          <h3 className="font-medium">Sample Data Table</h3>
        </div>
        <div className="p-4">
          <p className="text-sm text-gray-600">
            This would be your table content. Currently showing page {currentPage} 
            with {pageSize} items per page.
          </p>
          <div className="mt-2 space-y-2">
            {Array.from({ length: Math.min(pageSize, totalItems - (currentPage - 1) * pageSize) }, (_, i) => (
              <div key={i} className="p-2 bg-gray-100 rounded text-sm">
                Item {(currentPage - 1) * pageSize + i + 1}
              </div>
            ))}
          </div>
        </div>
        
        {/* Pagination Component */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          pageSizeOptions={[10, 25, 50, 100]}
          total={totalItems}
          itemName="items"
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      </div>
      
      {/* Current state display */}
      <div className="text-sm text-gray-600">
        <p>Current Page: {currentPage}</p>
        <p>Page Size: {pageSize}</p>
        <p>Total Items: {totalItems}</p>
        <p>Total Pages: {totalPages}</p>
      </div>
    </div>
  )
}