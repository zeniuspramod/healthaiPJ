"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, AlertCircle, RefreshCw } from "lucide-react"

import { cn } from "../lib/utils"
import { Button } from "./button"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./select"
import { Alert, AlertDescription } from "./alert"

interface PaginationProps {
    currentPage: number
    totalPages: number
    pageSize: number
    pageSizeOptions: number[]
    total: number
    itemName: string // e.g., "tenants", "specialties"
    onPageChange: (page: number) => void
    onPageSizeChange: (pageSize: number) => void
    isLoading?: boolean
    className?: string
    // Error handling props
    isError?: boolean
    error?: Error | null
    onRetry?: () => void
}

const Pagination = React.forwardRef<HTMLDivElement, PaginationProps>(
    ({
        currentPage,
        totalPages,
        pageSize,
        pageSizeOptions,
        total,
        itemName,
        onPageChange,
        onPageSizeChange,
        isLoading = false,
        className,
        isError = false,
        error = null,
        onRetry,
    }, ref) => {
        // Calculate display range
        const startItem = (currentPage - 1) * pageSize + 1
        const endItem = Math.min(currentPage * pageSize, total)

        // Handle page navigation with error recovery
        const handleFirstPage = () => {
            const targetPage = 1
            if (targetPage >= 1 && targetPage <= Math.max(1, totalPages)) {
                onPageChange(targetPage)
            }
        }

        const handlePreviousPage = () => {
            const targetPage = Math.max(1, currentPage - 1)
            if (targetPage >= 1 && targetPage <= Math.max(1, totalPages)) {
                onPageChange(targetPage)
            }
        }

        const handleNextPage = () => {
            const targetPage = Math.min(Math.max(1, totalPages), currentPage + 1)
            if (targetPage >= 1 && targetPage <= Math.max(1, totalPages)) {
                onPageChange(targetPage)
            }
        }

        const handleLastPage = () => {
            const targetPage = Math.max(1, totalPages)
            if (targetPage >= 1 && targetPage <= Math.max(1, totalPages)) {
                onPageChange(targetPage)
            }
        }

        // Handle page size change
        const handlePageSizeChange = (newPageSize: string) => {
            const pageSize = parseInt(newPageSize, 10)
            if (pageSize > 0 && pageSizeOptions.includes(pageSize)) {
                onPageSizeChange(pageSize)
            }
        }

        // Handle retry functionality
        const handleRetry = () => {
            if (onRetry) {
                onRetry()
            }
        }

        // Show error state if there's an error
        if (isError && error) {
            return (
                <div
                    ref={ref}
                    className={cn(
                        "flex items-center justify-between px-2 py-4 border-t bg-background",
                        className
                    )}
                >
                    <Alert className="flex-1 mr-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                            Failed to load {itemName}: {error.message}
                        </AlertDescription>
                    </Alert>
                    {onRetry && (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRetry}
                            className="flex items-center gap-2"
                        >
                            <RefreshCw className="h-4 w-4" />
                            Retry
                        </Button>
                    )}
                </div>
            )
        }

        // Don't render if there's only one page or no items (but not in error state)
        if (!isError && (totalPages <= 1 || total === 0)) {
            return null
        }

        return (
            <div
                ref={ref}
                className={cn(
                    "flex items-center justify-between px-2 py-4 border-t bg-background",
                    className
                )}
                role="navigation"
                aria-label="Pagination Navigation"
            >
                {/* Items info and page size selector */}
                <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                        <span>
                            Showing {startItem} to {endItem} of {total} {itemName}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <span>Show</span>
                        <Select
                            value={pageSize.toString()}
                            onValueChange={handlePageSizeChange}
                            disabled={isLoading || isError}
                        >
                            <SelectTrigger className="w-[70px] h-8">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {pageSizeOptions.map((option) => (
                                    <SelectItem key={option} value={option.toString()}>
                                        {option}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <span>per page</span>
                    </div>
                </div>

                {/* Navigation controls */}
                <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleFirstPage}
                            disabled={currentPage === 1 || isLoading || isError}
                            aria-label="Go to first page"
                            className="h-8 w-8 p-0"
                        >
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1 || isLoading || isError}
                            aria-label="Go to previous page"
                            className="h-8 w-8 p-0"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                    </div>

                    <div className="flex items-center gap-1 text-sm font-medium min-w-[100px] justify-center">
                        <span>
                            Page {currentPage} of {totalPages}
                        </span>
                    </div>

                    <div className="flex items-center gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleNextPage}
                            disabled={currentPage === totalPages || isLoading || isError}
                            aria-label="Go to next page"
                            className="h-8 w-8 p-0"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleLastPage}
                            disabled={currentPage === totalPages || isLoading || isError}
                            aria-label="Go to last page"
                            className="h-8 w-8 p-0"
                        >
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            </div>
        )
    }
)

Pagination.displayName = "Pagination"

export { Pagination }
export type { PaginationProps }
