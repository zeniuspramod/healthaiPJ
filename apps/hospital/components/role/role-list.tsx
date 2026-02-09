/**
 * Role List Component
 * Location: apps/hospital/components/role/role-list.tsx
 * Requirements: 7.1, 7.7
 */

'use client'

import { useState, useCallback } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Button,
  Input,
  Skeleton,
  Badge,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@healthai/ui'
import {
  Search,
  Plus,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Users,
  Shield,
  ShieldCheck,
  Copy,
} from 'lucide-react'
import { useRoleList } from '@/lib/hooks/use-role'
import { useDebounce } from '@/lib/hooks/use-debounce'
import type { RoleResponse } from '@/services/role'

// ============================================================================
// TYPES
// ============================================================================

interface RoleListProps {
  initialPage?: number
  initialSearch?: string
}

// ============================================================================
// COMPONENT
// ============================================================================

export function RoleList({ initialPage = 1, initialSearch = '' }: RoleListProps) {
  const router = useRouter()
  const pathname = usePathname()

  // State
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const pageSize = 20

  const debouncedSearch = useDebounce(search, 300)

  // Data fetching
  const { data, error, isLoading, mutate } = useRoleList({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    isSystemRole: typeFilter === 'all' ? undefined : typeFilter === 'system',
    sortBy: 'displayName',
    sortOrder: 'asc',
  })

  // Handlers
  const updateUrl = useCallback(
    (newPage: number, newSearch: string) => {
      const params = new URLSearchParams()
      if (newPage > 1) params.set('page', String(newPage))
      if (newSearch) params.set('search', newSearch)
      router.push(
        `${pathname}${params.toString() ? `?${params.toString()}` : ''}`,
        { scroll: false }
      )
    },
    [router, pathname]
  )

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
    updateUrl(1, value)
  }

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
    updateUrl(newPage, search)
  }

  const handleRefresh = () => mutate()
  const handleAddNew = () => router.push(`${pathname}/new`)
  const handleRowClick = (id: string) => router.push(`${pathname}/${id}`)
  const handleClone = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    router.push(`${pathname}/new?clone=${id}`)
  }

  // Loading state
  if (isLoading) return <RoleListSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load roles</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const items = data?.data ?? []
  const pagination = data?.pagination ?? {
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrevious: false,
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Roles & Permissions</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Role
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-4 mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Role Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="system">System Roles</SelectItem>
              <SelectItem value="custom">Custom Roles</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <EmptyState onAddNew={handleAddNew} />
        ) : (
          <>
            <RoleTable
              items={items}
              onRowClick={handleRowClick}
              onClone={handleClone}
            />
            <Pagination
              page={page}
              pageSize={pageSize}
              pagination={pagination}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center p-8">
      <Shield className="h-12 w-12 text-muted-foreground mb-4" />
      <p className="text-sm text-muted-foreground">No roles found</p>
      <Button onClick={onAddNew} variant="outline" size="sm" className="mt-4">
        <Plus className="h-4 w-4 mr-2" />
        Add First Role
      </Button>
    </div>
  )
}

function RoleTable({
  items,
  onRowClick,
  onClone,
}: {
  items: RoleResponse[]
  onRowClick: (id: string) => void
  onClone: (e: React.MouseEvent, id: string) => void
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Role</TableHead>
          <TableHead>Description</TableHead>
          <TableHead className="text-center">Users</TableHead>
          <TableHead className="text-center">Permissions</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-[80px]">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.map((item) => (
          <TableRow
            key={item.id}
            className="cursor-pointer hover:bg-muted/50"
            onClick={() => onRowClick(item.id)}
          >
            <TableCell>
              <div className="flex items-center gap-2">
                {item.isSystemRole ? (
                  <ShieldCheck className="h-4 w-4 text-blue-500" />
                ) : (
                  <Shield className="h-4 w-4 text-muted-foreground" />
                )}
                <div>
                  <div className="font-medium">{item.displayName}</div>
                  <div className="text-xs text-muted-foreground font-mono">
                    {item.name}
                  </div>
                </div>
              </div>
            </TableCell>
            <TableCell className="text-muted-foreground max-w-[200px] truncate">
              {item.description || '-'}
            </TableCell>
            <TableCell className="text-center">
              <div className="flex items-center justify-center gap-1">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{item.userCount}</span>
              </div>
            </TableCell>
            <TableCell className="text-center">{item.permissionCount}</TableCell>
            <TableCell>
              <Badge variant={item.isSystemRole ? 'default' : 'outline'}>
                {item.isSystemRole ? 'System' : 'Custom'}
              </Badge>
            </TableCell>
            <TableCell>
              <Badge variant={item.isActive ? 'default' : 'secondary'}>
                {item.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </TableCell>
            <TableCell>
              <Button
                variant="ghost"
                size="sm"
                onClick={(e) => onClone(e, item.id)}
                title="Clone role"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function Pagination({
  page,
  pageSize,
  pagination,
  onPageChange,
}: {
  page: number
  pageSize: number
  pagination: { total: number; totalPages: number; hasNext: boolean; hasPrevious: boolean }
  onPageChange: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-muted-foreground">
        Showing {(page - 1) * pageSize + 1} to{' '}
        {Math.min(page * pageSize, pagination.total)} of {pagination.total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={!pagination.hasPrevious}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="text-sm">
          Page {page} of {pagination.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={!pagination.hasNext}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

export function RoleListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-40" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-[160px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
