"use client"

import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Avatar, AvatarFallback } from "@healthai/ui"
import { Search, Filter, Loader2 } from "lucide-react"
import { usePatients } from "@/lib/hooks/use-patients"
import { calculateAge } from "@/lib/utils/date-utils"
import { getInitials, formatPhoneNumber } from "@/lib/utils/format-utils"
import Link from "next/link"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { AddPatientDialog } from "@/components/patients/add-patient-dialog"
import { useDebounce } from "@/lib/hooks/use-debounce"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@healthai/ui"

export default function PatientsPage() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 500)

  const { patients, isLoading, isError, meta, mutate } = usePatients({
    search: debouncedSearch,
    page: 1,
    limit: 50,
  })

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Patients</h1>
              <p className="text-muted-foreground">Manage patient records and medical history</p>
            </div>
            <AddPatientDialog onSuccess={() => mutate()} />
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, MRN, or email..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <Button variant="outline">
                  <Filter className="mr-2 h-4 w-4" />
                  Filters
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
                </div>
              ) : isError ? (
                <div className="text-center py-12">
                  <p className="text-red-600">Failed to load patients. Please try again.</p>
                </div>
              ) : (
                <>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>MRN</TableHead>
                          <TableHead>Age / Gender</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Conditions</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {patients.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={7} className="h-24 text-center">
                              No patients found.
                            </TableCell>
                          </TableRow>
                        ) : (
                          patients.map((patient) => (
                            <TableRow key={patient.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.push(`/dashboard/patients/${patient.id}`)}>
                              <TableCell className="font-medium">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-8 w-8 bg-[#FF6B35]">
                                    <AvatarFallback className="bg-[#FF6B35] text-white text-xs">
                                      {getInitials(patient.firstName, patient.lastName)}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    {patient.firstName} {patient.lastName}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>{patient.mrn}</TableCell>
                              <TableCell>
                                {calculateAge(new Date(patient.dateOfBirth))} yrs / <span className="capitalize">{patient.gender}</span>
                              </TableCell>
                              <TableCell>{formatPhoneNumber(patient.phone)}</TableCell>
                              <TableCell>
                                {/* @ts-ignore */}
                                {patient.conditions?.length > 0 ? (
                                  <div className="flex gap-1 flex-wrap">
                                    {/* @ts-ignore */}
                                    {patient.conditions.slice(0, 2).map((c: any, i: number) => (
                                      <Badge key={i} variant="secondary" className="text-[10px]">
                                        {c.name}
                                      </Badge>
                                    ))}
                                    {/* @ts-ignore */}
                                    {patient.conditions.length > 2 && (
                                      <Badge variant="secondary" className="text-[10px]">
                                        {/* @ts-ignore */}
                                        +{patient.conditions.length - 2}
                                      </Badge>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-xs">-</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Active</Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                <Button variant="ghost" size="sm" asChild>
                                  <Link href={`/dashboard/patients/${patient.id}`}>View</Link>
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {meta && (
                    <div className="flex items-center justify-between space-x-2 py-4">
                      <div className="text-sm text-muted-foreground">
                        Showing {patients.length} of {meta.total} patients
                      </div>
                      <div className="space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => mutate()} // Ideally this would update page state
                          disabled={meta.page === 1}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => mutate()} // Ideally this would update page state
                          disabled={patients.length < meta.limit}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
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

