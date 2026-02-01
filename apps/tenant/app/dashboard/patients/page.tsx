"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, Input, Button, Badge, Pagination } from "@healthai/ui"
import { Search, UserPlus, Loader2 } from "lucide-react"
import { usePatients } from "@/lib/hooks/use-patients"
import { calculateAge } from "@/lib/utils/date-utils"
import { formatPhoneNumber } from "@/lib/utils/format-utils"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AddPatientDialog } from "@/components/patients/add-patient-dialog"
import { useDebounce } from "@/lib/hooks/use-debounce"

export default function PatientsPage() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 500)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1)
  }, [debouncedSearch])

  const { patients, isLoading, isError, meta, mutate } = usePatients({
    search: debouncedSearch,
    page: currentPage,
    limit: pageSize,
  })

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Patients</h1>
              <p className="text-muted-foreground">Manage patient records and medical history.</p>
            </div>
            <AddPatientDialog onSuccess={() => mutate()}>
              <Button>
                <UserPlus className="mr-2 h-4 w-4" />
                Register Patient
              </Button>
            </AddPatientDialog>
          </div>

          {/* Content Card - Standardized */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-4 space-y-0">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search patients by name or phone..."
                  className="pl-8 max-w-sm"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1) // Reset to first page on search
                  }}
                />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-red-600">Failed to load patients. Please try again.</p>
                </div>
              ) : (
                <>
                  {/* Table - Standardized Structure */}
                  <div className="rounded-md border">
                    <table className="w-full caption-bottom text-sm">
                      <thead className="[&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Patient Name
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">MRN</th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Age / Gender
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                            Contact
                          </th>
                          <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                          <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="[&_tr:last-child]:border-0">
                        {patients.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-4 text-center">
                              No patients found
                            </td>
                          </tr>
                        ) : (
                          patients.map((patient) => (
                            <tr
                              key={patient.id}
                              className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted cursor-pointer"
                              onClick={() => router.push(`/dashboard/patients/${patient.id}`)}
                            >
                              <td className="p-4 align-middle font-medium">
                                {patient.firstName} {patient.lastName}
                              </td>
                              <td className="p-4 align-middle">
                                <Badge variant="outline" className="font-mono text-xs">
                                  {patient.mrn || "N/A"}
                                </Badge>
                              </td>
                              <td className="p-4 align-middle">
                                {calculateAge(new Date(patient.dateOfBirth))} yrs /{" "}
                                <span className="capitalize">{patient.gender}</span>
                              </td>
                              <td className="p-4 align-middle">{formatPhoneNumber(patient.phone)}</td>
                              <td className="p-4 align-middle">
                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>
                              </td>
                              <td className="p-4 align-middle text-right">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    router.push(`/dashboard/patients/${patient.id}`)
                                  }}
                                >
                                  View
                                </Button>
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
                      itemName="patients"
                      onPageChange={(page) => setCurrentPage(page)}
                      onPageSizeChange={(newPageSize) => {
                        setPageSize(newPageSize)
                        setCurrentPage(1) // Reset to first page when page size changes
                      }}
                      isLoading={isLoading}
                      isError={isError}
                      error={isError ? new Error("Failed to load patients") : null}
                      onRetry={() => mutate()}
                    />
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
