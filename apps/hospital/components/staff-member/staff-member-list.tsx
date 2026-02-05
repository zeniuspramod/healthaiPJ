/**
 * StaffMember List Component
 * Location: apps/hospital/components/staff-member/staff-member-list.tsx
 * Requirements: 2.10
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
  Building2,
  Phone,
  Mail,
} from 'lucide-react'
import { useStaffMemberList } from '@/lib/hooks/use-staff-member'
import { useDebounce } from '@/lib/hooks/use-debounce'
import type { StaffMemberResponse, StaffCategory, StaffStatus } from '@/services/staff-member/staff-member.contract'
import { formatDate } from '@/lib/infrastructure/india-formatters'

// =============================================================================
// CONSTANTS
// =============================================================================

const STAFF_CATEGORIES: { value: StaffCategory; label: string }[] = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'nurse', label: 'Nurse' },
  { value: 'technician', label: 'Technician' },
  { value: 'pharmacist', label: 'Pharmacist' },
  { value: 'receptionist', label: 'Receptionist' },
  { value: 'lab_technician', label: 'Lab Technician' },
  { value: 'admin', label: 'Admin' },
  { value: 'driver', label: 'Driver' },
  { value: 'housekeeping', label: 'Housekeeping' },
  { value: 'security', label: 'Security' },
]

const STATUS_VARIANTS: Record<StaffStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  active: 'default',
  on_leave: 'secondary',
  suspended: 'destructive',
  terminated: 'outline',
}

const STATUS_LABELS: Record<StaffStatus, string> = {
  active: 'Active',
  on_leave: 'On Leave',
  suspended: 'Suspended',
  terminated: 'Terminated',
}

// =============================================================================
// TYPES
// =============================================================================

interface StaffMemberListProps {
  initialPage?: number
  initialSearch?: string
}

// =============================================================================
// COMPONENT
// =============================================================================

export function StaffMemberList({ initialPage = 1, initialSearch = '' }: StaffMemberListProps) {
  const router = useRouter()
  const pathname = usePathname()

  // State
  const [search, setSearch] = useState(initialSearch)
  const [page, setPage] = useState(initialPage)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const pageSize = 20

  const debouncedSearch = useDebounce(search, 300)

  // Data fetching
  const { data, error, isLoading, mutate } = useStaffMemberList({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: statusFilter === 'all' ? undefined : (statusFilter as StaffStatus),
    category: categoryFilter === 'all' ? undefined : (categoryFilter as StaffCategory),
    sortBy: 'firstName',
    sortOrder: 'asc',
  })

  // Handlers
  const updateUrl = useCallback(
    (newPage: number, newSearch: string) => {
      const params = new URLSearchParams()
      if (newPage > 1) params.set('page', String(newPage))
      if (newSearch) params.set('search', newSearch)
      router.push(`${pathname}${params.toString() ? `?${params.toString()}` : ''}`, { scroll: false })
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

  // Loading state
  if (isLoading) return <StaffMemberListSkeleton />

  // Error state
  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
          <AlertCircle className="h-12 w-12 text-destructive" />
          <p className="text-sm text-muted-foreground">Failed to load staff members</p>
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  const items = data?.data ?? []
  const pagination = data?.pagination ?? { total: 0, totalPages: 0, hasNext: false, hasPrevious: false }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Staff Members</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button onClick={handleAddNew} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Staff
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, phone..."
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {STAFF_CATEGORIES.map((cat) => (
                <SelectItem key={cat.value} value={cat.value}>
                  {cat.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on_leave">On Leave</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
              <SelectItem value="terminated">Terminated</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>

      <CardContent>
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">No staff members found</p>
            <Button onClick={handleAddNew} variant="outline" size="sm" className="mt-4">
              <Plus className="h-4 w-4 mr-2" />
              Add First Staff Member
            </Button>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Joining Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item: StaffMemberResponse) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleRowClick(item.id)}
                  >
                    <TableCell className="font-mono text-sm">{item.employeeId}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{item.fullName}</div>
                        <div className="text-xs text-muted-foreground">{item.designation}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {item.category.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {item.departmentName ? (
                        <div className="flex items-center gap-1">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{item.departmentName}</span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm space-y-0.5">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          <span>+91 {item.phone}</span>
                        </div>
                        {item.email && (
                          <div className="flex items-center gap-1 text-muted-foreground text-xs">
                            <Mail className="h-3 w-3" />
                            <span>{item.email}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(item.joiningDate)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANTS[item.status]}>
                        {STATUS_LABELS[item.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, pagination.total)} of{' '}
                {pagination.total}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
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
                  onClick={() => handlePageChange(page + 1)}
                  disabled={!pagination.hasNext}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

// =============================================================================
// SKELETON
// =============================================================================

export function StaffMemberListSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-9" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-4">
          <Skeleton className="h-10 flex-1 min-w-[200px]" />
          <Skeleton className="h-10 w-[160px]" />
          <Skeleton className="h-10 w-[140px]" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
