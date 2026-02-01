"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, Input, Button, Badge, Pagination } from "@healthai/ui"
import { Search, UserPlus, Filter, Loader2 } from "lucide-react"
import { useStaff, StaffWithUser, deleteStaff } from "@/lib/hooks/use-staff"
import { StaffFilters, type StaffFiltersState } from "@/components/staff/staff-filters"
import { StaffForm } from "@/components/staff/staff-form"
import { toast } from "sonner"
import { useDebounce } from "@/lib/hooks/use-debounce"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@healthai/ui"

export default function StaffManagementPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 500)
  const [filters, setFilters] = useState<StaffFiltersState>({})
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [staffToEdit, setStaffToEdit] = useState<StaffWithUser | null>(null)
  const [staffToDelete, setStaffToDelete] = useState<StaffWithUser | null>(null)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Reset to page 1 when search or filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch, filters.department, filters.role, filters.employmentType])

  // Fetch staff using the hook with pagination
  const { staff, isLoading, isError, meta, mutate } = useStaff({
    page: currentPage,
    limit: pageSize,
    search: debouncedSearch,
    department: filters.department,
    role: filters.role,
    employmentType: filters.employmentType,
  })

  const handleEdit = (staffMember: StaffWithUser) => {
    setStaffToEdit(staffMember)
    setIsFormOpen(true)
  }

  const handleDelete = async () => {
    if (!staffToDelete) return

    try {
      await deleteStaff(staffToDelete.id)
      toast.success("Staff member deleted successfully")
      mutate()
    } catch (error) {
      toast.error("Failed to delete staff member")
    } finally {
      setStaffToDelete(null)
    }
  }

  const handleFormSuccess = () => {
    mutate()
  }

  const handleOpenForm = () => {
    setStaffToEdit(null)
    setIsFormOpen(true)
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Staff Management</h1>
              <p className="text-muted-foreground">Manage hospital staff, roles, and departments.</p>
            </div>
            <Button onClick={handleOpenForm}>
              <UserPlus className="mr-2 h-4 w-4" />
              Add Staff Member
            </Button>
          </div>

          {/* Content Card - Standardized */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search staff by name..."
                  className="pl-8 max-w-sm"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1) // Reset to first page on search
                  }}
                />
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Filter className="mr-2 h-4 w-4" />
                    Filters
                    {(filters.department || filters.role || filters.employmentType) && (
                      <Badge
                        variant="secondary"
                        className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center"
                      >
                        {[filters.department, filters.role, filters.employmentType].filter(Boolean).length}
                      </Badge>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80" align="end">
                  <StaffFilters filters={filters} onFiltersChange={setFilters} />
                </PopoverContent>
              </Popover>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-red-600">Failed to load staff. Please try again.</p>
                </div>
              ) : (
                <>
                  {/* Table - Standardized Structure */}
                  <div className="rounded-md border">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Staff Name
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Role</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Department
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Employment Type
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                          <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {staff.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-4 text-center">
                              No staff members found
                            </td>
                          </tr>
                        ) : (
                          staff.map((staffMember) => (
                            <tr
                              key={staffMember.id}
                              className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted"
                            >
                              <td className="p-4 align-middle font-medium">
                                {staffMember.user?.firstName} {staffMember.user?.lastName}
                              </td>
                              <td className="p-4 align-middle">
                                <Badge variant="outline" className="capitalize">
                                  {staffMember.role?.replace(/_/g, " ")}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle">{staffMember.departmentId || "N/A"}</td>
                              <td className="p-4 align-middle">
                                <span className="capitalize">
                                  {staffMember.employmentType?.replace(/-/g, " ") || "N/A"}
                                </span>
                              </td>
                              <td className="p-4 align-middle">
                                <Badge
                                  className={
                                    staffMember.user?.isActive
                                      ? "bg-green-100 text-green-700 hover:bg-green-100"
                                      : "bg-gray-100 text-gray-700 hover:bg-gray-100"
                                  }
                                >
                                  {staffMember.user?.isActive ? "Active" : "Inactive"}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle text-right">
                                <div className="flex justify-end gap-2">
                                  <Button variant="ghost" size="sm" onClick={() => handleEdit(staffMember)}>
                                    Edit
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setStaffToDelete(staffMember)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Shared Pagination Component - Always displayed */}
                  {meta && (
                    <Pagination
                      currentPage={currentPage}
                      totalPages={Math.max(1, meta.totalPages)}
                      pageSize={pageSize}
                      pageSizeOptions={[10, 25, 50, 100]}
                      total={meta.total}
                      itemName="staff members"
                      onPageChange={(page) => setCurrentPage(page)}
                      onPageSizeChange={(newPageSize) => {
                        setPageSize(newPageSize)
                        setCurrentPage(1) // Reset to first page when page size changes
                      }}
                      isLoading={isLoading}
                      isError={isError}
                      error={isError ? new Error("Failed to load staff") : null}
                      onRetry={() => mutate()}
                    />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <StaffForm
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
          staffToEdit={staffToEdit}
          onSuccess={handleFormSuccess}
        />

        <AlertDialog open={!!staffToDelete} onOpenChange={(open) => !open && setStaffToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the staff member and their associated user
                account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
