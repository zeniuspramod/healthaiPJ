"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Users, UserPlus, Building2, Star, Loader2 } from "lucide-react"
import { useStaff, StaffWithUser, deleteStaff } from "@/lib/hooks/use-staff"
import { StaffList } from "@/components/staff/staff-list"
import { StaffFilters, type StaffFiltersState } from "@/components/staff/staff-filters"
import { StaffForm } from "@/components/staff/staff-form"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function StaffManagementPage() {
  const [view, setView] = useState<"grid" | "table">("grid")
  const [filters, setFilters] = useState<StaffFiltersState>({})
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [staffToEdit, setStaffToEdit] = useState<StaffWithUser | null>(null)
  const [staffToDelete, setStaffToDelete] = useState<StaffWithUser | null>(null)

  // Fetch staff using the hook
  const { staff, isLoading, mutate } = useStaff({
    limit: 100,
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

  // Calculate stats
  const totalStaff = staff.length
  const activeStaff = staff.filter((s) => s.user.isActive).length
  const departments = new Set(staff.map((s) => s.department)).size
  const avgRating =
    staff.reduce((sum, s) => sum + (s.performanceRating || 0), 0) / (staff.filter(s => s.performanceRating).length || 1)

  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Staff Management</h1>
              <p className="text-muted-foreground">Manage hospital staff, roles, and departments</p>
            </div>
            <Button className="gap-2" onClick={handleOpenForm}>
              <UserPlus className="h-4 w-4" />
              Add Staff Member
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "-" : totalStaff}</div>
                <p className="text-xs text-muted-foreground">Across all departments</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
                <Users className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "-" : activeStaff}</div>
                <p className="text-xs text-muted-foreground">
                  {isLoading ? "-" : ((activeStaff / (totalStaff || 1)) * 100).toFixed(0)}% active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Departments</CardTitle>
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "-" : departments}</div>
                <p className="text-xs text-muted-foreground">Active departments</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Performance</CardTitle>
                <Star className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{isLoading ? "-" : avgRating.toFixed(1)}</div>
                <p className="text-xs text-muted-foreground">Out of 5.0</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card>
            <StaffFilters filters={filters} onFiltersChange={setFilters} />
          </Card>

          {/* Staff List */}
          <Tabs value={view} onValueChange={(v) => setView(v as "grid" | "table")} className="space-y-4">
            <TabsList>
              <TabsTrigger value="grid">Grid View</TabsTrigger>
              <TabsTrigger value="table">Table View</TabsTrigger>
            </TabsList>

            <TabsContent value="grid" className="space-y-4">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <StaffList
                  staff={staff}
                  view="grid"
                  onEdit={handleEdit}
                  onDelete={setStaffToDelete}
                />
              )}
            </TabsContent>

            <TabsContent value="table" className="space-y-4">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : (
                <StaffList
                  staff={staff}
                  view="table"
                  onEdit={handleEdit}
                  onDelete={setStaffToDelete}
                />
              )}
            </TabsContent>
          </Tabs>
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
                This action cannot be undone. This will permanently delete the staff member
                and their associated user account.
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

