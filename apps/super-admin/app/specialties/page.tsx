"use client"

import { SuperAdminLayout } from "@/components/super-admin-layout"
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, Label,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Badge,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  useToast,
  Pagination,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@healthai/ui"
import { Plus, Loader2, Stethoscope, Users, Eye, Trash2, Search } from "lucide-react"
import { useState, useEffect, Suspense } from "react"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"
import { useSpecialties, type Specialty } from "@/lib/hooks"
import { CreateSpecialtyDialog } from "@/components/super-admin/create-specialty-dialog"
import { EditSpecialtyDialog } from "@/components/super-admin/edit-specialty-dialog"
import { useRouter, useSearchParams } from "next/navigation"

function SpecialtiesContent() {
  const { toast } = useToast()
  const router = useRouter()
  const searchParams = useSearchParams()

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingSpecialty, setEditingSpecialty] = useState<Specialty | null>(null)
  const [deactivatingSpecialty, setDeactivatingSpecialty] = useState<Specialty | null>(null)
  const [isDeactivating, setIsDeactivating] = useState(false)

  // URL state management
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1', 10))
  const [pageSize, setPageSize] = useState(parseInt(searchParams.get('pageSize') || '10', 10))

  // Use the new hook with pagination
  const { specialties, total, totalPages, isLoading, isError, error, mutate } = useSpecialties({
    search: search || undefined,
    page,
    pageSize,
  })

  // Update URL when state changes
  useEffect(() => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (page > 1) params.set('page', page.toString())
    if (pageSize !== 10) params.set('pageSize', pageSize.toString())

    const newUrl = `/specialties${params.toString() ? `?${params.toString()}` : ''}`
    router.replace(newUrl, { scroll: false })
  }, [search, page, pageSize, router])

  // Handle search with debouncing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (page !== 1) {
        setPage(1) // Reset to first page when searching
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const handlePageChange = (newPage: number) => {
    setPage(newPage)
  }

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize)
    setPage(1) // Reset to first page when changing page size
  }

  const handleDeactivate = async () => {
    if (!deactivatingSpecialty) return

    setIsDeactivating(true)
    try {
      const response = await fetch(`/api/specialties/${deactivatingSpecialty.id}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to deactivate specialty")
      }

      toast({
        title: "Specialty deactivated",
        description: "The specialty has been successfully deactivated.",
      })

      mutate()
      setDeactivatingSpecialty(null)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to deactivate specialty",
        variant: "destructive",
      })
    } finally {
      setIsDeactivating(false)
    }
  }

  return (
    <SuperAdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-[#1E3A5F]">Medical Specialties</h1>
            <p className="text-muted-foreground">
              Manage medical specialties for tenant categorization
            </p>
          </div>
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            <Plus className="h-4 w-4 mr-2 flex-shrink-0" />
            <span className="truncate">Create Specialty</span>
          </Button>
        </div>

        {/* Search */}
        <Card>
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search specialties by name, description, or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Specialties Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">
              Specialties {total > 0 && `(${total})`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-secondary" />
              </div>
            ) : isError ? (
              <div className="text-center py-12">
                <p className="text-red-600">Failed to load specialties. Please try again.</p>
              </div>
            ) : specialties && specialties.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Specialty</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Tenants</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {specialties.map((specialty) => (
                        <TableRow key={specialty.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="bg-secondary/10 p-2 rounded-lg">
                                <Stethoscope className="h-4 w-4 text-secondary" />
                              </div>
                              <div>
                                <p className="font-medium text-[#1E3A5F]">{specialty.name}</p>
                                {specialty.description && (
                                  <p className="text-sm text-muted-foreground">
                                    {specialty.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {specialty.code ? (
                              <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                                {specialty.code}
                              </code>
                            ) : (
                              <span className="text-sm text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={specialty.isActive ? "default" : "secondary"}
                              className={
                                specialty.isActive
                                  ? "bg-green-100 text-green-800 hover:bg-green-100"
                                  : "bg-gray-100 text-gray-800 hover:bg-gray-100"
                              }
                            >
                              {specialty.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                {specialty._count?.tenants || 0}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 hover:bg-blue-50"
                                      onClick={() => setEditingSpecialty(specialty)}
                                    >
                                      <Eye className="h-4 w-4 text-blue-600" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>View Details</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>

                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    {specialty.isActive ? (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 hover:bg-red-50"
                                        onClick={() => setDeactivatingSpecialty(specialty)}
                                      >
                                        <Trash2 className="h-4 w-4 text-red-600" />
                                      </Button>
                                    ) : (
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 hover:bg-gray-50 opacity-50 cursor-not-allowed"
                                        disabled
                                      >
                                        <Trash2 className="h-4 w-4 text-gray-400" />
                                      </Button>
                                    )}
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>{specialty.isActive ? "Deactivate Specialty" : "Already Inactive"}</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  pageSize={pageSize}
                  pageSizeOptions={[10, 25, 50, 100]}
                  total={total}
                  itemName="specialties"
                  onPageChange={handlePageChange}
                  onPageSizeChange={handlePageSizeChange}
                  isLoading={isLoading}
                  isError={isError}
                  error={error}
                  onRetry={() => mutate()}
                />
              </>
            ) : (
              <div className="text-center py-12">
                <Stethoscope className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {search ? 'No specialties match your search' : 'No specialties found'}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {search ? 'Try adjusting your search terms' : 'Create your first specialty to get started'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Create Specialty Dialog */}
      <CreateSpecialtyDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSuccess={() => {
          mutate()
          setIsCreateDialogOpen(false)
        }}
      />

      {/* Edit Specialty Dialog */}
      {editingSpecialty && (
        <EditSpecialtyDialog
          open={!!editingSpecialty}
          onOpenChange={(open) => !open && setEditingSpecialty(null)}
          specialty={editingSpecialty}
          onSuccess={() => {
            mutate()
            setEditingSpecialty(null)
          }}
        />
      )}

      {/* Deactivate Confirmation Dialog */}
      <AlertDialog
        open={!!deactivatingSpecialty}
        onOpenChange={(open: boolean) => !open && setDeactivatingSpecialty(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Specialty</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate "{deactivatingSpecialty?.name}"?
              <br />
              <br />
              This will prevent new tenant associations, but existing associations will be
              preserved. This action can be reversed by editing the specialty.
              {deactivatingSpecialty?._count?.tenants && deactivatingSpecialty._count.tenants > 0 && (
                <>
                  <br />
                  <br />
                  <strong>
                    {deactivatingSpecialty._count.tenants}{" "}
                    {deactivatingSpecialty._count.tenants === 1 ? "tenant is" : "tenants are"}{" "}
                    currently associated with this specialty.
                  </strong>
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeactivating}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              disabled={isDeactivating}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeactivating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                "Deactivate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SuperAdminLayout>
  )
}


function SpecialtiesPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <SpecialtiesContent />
    </Suspense>
  )
}

export default withSuperAdminPage(SpecialtiesPage)


