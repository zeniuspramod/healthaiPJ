"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import {
  Building2,
  Bed,
  UserPlus,
  Search,
  Activity,
  Clock,
  AlertCircle,
  CheckCircle,
  Users,
  Shield,
  Loader2,
  AlertTriangle,
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"
import { useLicenseValidation } from "@/lib/hooks/use-license-validation"
import Link from "next/link"
import { NewAdmissionDialog } from "@/components/inpatients/new-admission-dialog"
import { AdmissionDetailsDialog } from "@/components/inpatients/admission-details-dialog"
import { UpdateAdmissionStatusDialog } from "@/components/inpatients/update-admission-status-dialog"
import { NewWardDialog } from "@/components/inpatients/new-ward-dialog"
import { EditWardDialog } from "@/components/inpatients/edit-ward-dialog"
import { EditBedDialog } from "@/components/inpatients/edit-bed-dialog"
import { TransferDialog } from "@/components/inpatients/transfer-dialog"
import { DischargeDialog } from "@/components/inpatients/discharge-dialog"
import { usePatients } from "@/lib/hooks/use-patients"
import { useDoctors } from "@/lib/hooks/use-doctors"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function InpatientPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedWard, setSelectedWard] = useState<string>("all")
  const [admissions, setAdmissions] = useState<any[]>([])
  const [wards, setWards] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // License validation for inpatient feature
  const {
    hasFeature: hasInpatientLicense,
    isLoading: licenseLoading,
    error: licenseError,
    warningMessage,
  } = useLicenseValidation("inpatient")

  // Dialog states
  const [showNewAdmission, setShowNewAdmission] = useState(false)
  const [showNewWard, setShowNewWard] = useState(false)
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null)
  const [showAdmissionDetails, setShowAdmissionDetails] = useState(false)
  const [showUpdateStatus, setShowUpdateStatus] = useState(false)
  const [showTransfer, setShowTransfer] = useState(false)
  const [showDischarge, setShowDischarge] = useState(false)
  const [selectedWardForEdit, setSelectedWardForEdit] = useState<any>(null)
  const [showEditWard, setShowEditWard] = useState(false)
  const [selectedBedForEdit, setSelectedBedForEdit] = useState<any>(null)
  const [showEditBed, setShowEditBed] = useState(false)

  // Data fetching hooks
  const { patients } = usePatients({ limit: 100 })
  const { doctors } = useDoctors()

  const fetchData = async () => {
    try {
      setLoading(true)
      const [admissionsRes, wardsRes] = await Promise.all([
        fetch("/api/inpatient/admissions"),
        fetch("/api/inpatient/wards"),
      ])

      if (admissionsRes.ok) {
        const admissionsData = await admissionsRes.json()
        const allAdmissions = admissionsData.admissions || []
        setAdmissions(allAdmissions)
      }

      if (wardsRes.ok) {
        const wardsData = await wardsRes.json()
        setWards(Array.isArray(wardsData) ? wardsData : wardsData.wards || [])
      }
    } catch (error) {
      console.error("Failed to fetch inpatient data:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // Reset to page 1 when search or ward filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedWard])

  const handleSuccess = () => {
    fetchData()
    setSelectedAdmission(null)
    setSelectedWardForEdit(null)
    setSelectedBedForEdit(null)
  }

  const activeAdmissions = admissions.filter((a) => a.status !== "discharged")
  const filteredAdmissions = activeAdmissions.filter((admission) => {
    const patient = admission.patient
    const matchesSearch =
      patient?.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.mrn?.toLowerCase().includes(searchQuery.toLowerCase())

    const bed = admission.bed
    const matchesWard = selectedWard === "all" || bed?.wardId === selectedWard

    return matchesSearch && matchesWard
  })

  // Update total count based on filtered results
  const filteredTotal = filteredAdmissions.length

  // Apply pagination to filtered results
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedAdmissions = filteredAdmissions.slice(startIndex, endIndex)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "admitted":
        return "bg-blue-500"
      case "in-treatment":
        return "bg-green-500"
      case "discharged":
        return "bg-gray-500"
      case "transferred":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  const getAdmissionTypeColor = (type: string) => {
    switch (type) {
      case "emergency":
        return "bg-red-500"
      case "planned":
        return "bg-blue-500"
      case "transfer":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  // Calculate bed statistics from wards
  const totalBeds = wards.reduce((sum, ward) => sum + (ward.capacity || 0), 0)
  const occupiedBeds = wards.reduce((sum, ward) => sum + (ward.occupiedBeds || 0), 0)
  const availableBeds = totalBeds - occupiedBeds
  const occupancyRate = totalBeds > 0 ? ((occupiedBeds / totalBeds) * 100).toFixed(1) : "0"

  // Flatten all beds for selection
  const allBeds = wards.flatMap((ward) => ward.beds?.map((bed: any) => ({ ...bed, ward })) || [])

  // Show license loading state
  if (licenseLoading) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
            <span className="ml-2 text-muted-foreground">Validating inpatient license...</span>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  // Show license error or no access
  if (licenseError || !hasInpatientLicense) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
        <DashboardLayout>
          <div className="space-y-6 p-8">
            {/* Header Section - Standardized */}
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Inpatient Management</h1>
              <p className="text-muted-foreground">Manage admissions, beds, and ward assignments</p>
            </div>

            <Alert className="border-red-200 bg-red-50">
              <Shield className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                {licenseError
                  ? `License validation failed: ${licenseError}`
                  : "Your organization does not have access to the Inpatient Management feature. Please contact your administrator to upgrade your subscription."}
              </AlertDescription>
            </Alert>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* License Warning */}
          {warningMessage && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">{warningMessage}</AlertDescription>
            </Alert>
          )}

          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Inpatient Management</h1>
              <p className="text-muted-foreground">Manage admissions, beds, and ward assignments</p>
            </div>
            <Button onClick={() => setShowNewAdmission(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              New Admission
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Admissions</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeAdmissions.length}</div>
                <p className="text-xs text-muted-foreground">Currently admitted patients</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Bed Occupancy</CardTitle>
                <Bed className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{occupancyRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {occupiedBeds} of {totalBeds} beds occupied
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available Beds</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{availableBeds}</div>
                <p className="text-xs text-muted-foreground">Ready for assignment</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Wards</CardTitle>
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{wards.length}</div>
                <p className="text-xs text-muted-foreground">Across all floors</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="admissions" className="space-y-4">
            <TabsList>
              <TabsTrigger value="admissions">Active Admissions</TabsTrigger>
              <TabsTrigger value="wards">Ward Overview</TabsTrigger>
              <TabsTrigger value="beds">Bed Management</TabsTrigger>
            </TabsList>

            {/* Admissions Tab */}
            <TabsContent value="admissions" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Active Admissions</CardTitle>
                      <CardDescription>Currently admitted patients and their status</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search patients..."
                          className="pl-8 w-[250px]"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                        />
                      </div>
                      <select
                        className="rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={selectedWard}
                        onChange={(e) => setSelectedWard(e.target.value)}
                      >
                        <option value="all">All Wards</option>
                        {wards.map((ward: any) => (
                          <option key={ward.id} value={ward.id}>
                            {ward.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {paginatedAdmissions.map((admission) => {
                      const patient = admission.patient
                      const doctor = admission.doctor
                      // Handle both direct bed relation and bedAssignments array
                      const bed = admission.bed || (admission.bedAssignments && admission.bedAssignments[0]?.bed)
                      const ward = bed?.ward

                      return (
                        <div
                          key={admission.id}
                          className="flex items-center justify-between border-b pb-4 last:border-0"
                        >
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/dashboard/patients/${patient?.id}`}
                                className="font-semibold hover:underline"
                              >
                                {patient?.firstName} {patient?.lastName}
                              </Link>
                              <Badge variant="outline" className="text-xs">
                                {patient?.mrn}
                              </Badge>
                              <Badge className={`${getStatusColor(admission.status)} text-white text-xs`}>
                                {admission.status}
                              </Badge>
                              <Badge className={`${getAdmissionTypeColor(admission.admissionType)} text-white text-xs`}>
                                {admission.admissionType}
                              </Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">
                              <span className="font-medium">Diagnosis:</span> {admission.diagnosis}
                            </div>
                            <div className="flex items-center gap-4 text-xs text-muted-foreground">
                              <span>
                                <Users className="inline h-3 w-3 mr-1" />
                                Dr. {doctor?.firstName} {doctor?.lastName}
                              </span>
                              <span>
                                <Bed className="inline h-3 w-3 mr-1" />
                                {bed ? `${bed.bedNumber} - ${ward?.name}` : "No Bed Assigned"}
                              </span>
                              <span>
                                <Clock className="inline h-3 w-3 mr-1" />
                                Admitted: {formatDate(admission.admissionDate)}
                              </span>
                              {admission.estimatedDischargeDate && (
                                <span>
                                  <AlertCircle className="inline h-3 w-3 mr-1" />
                                  Est. Discharge: {formatDate(admission.estimatedDischargeDate)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedAdmission(admission)
                                setShowAdmissionDetails(true)
                              }}
                            >
                              View Details
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedAdmission(admission)
                                setShowUpdateStatus(true)
                              }}
                            >
                              Update Status
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedAdmission(admission)
                                setShowTransfer(true)
                              }}
                            >
                              Transfer
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                setSelectedAdmission(admission)
                                setShowDischarge(true)
                              }}
                            >
                              Discharge
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Pagination */}
                  <Pagination
                    currentPage={currentPage}
                    totalPages={Math.max(1, Math.ceil(filteredTotal / pageSize))}
                    pageSize={pageSize}
                    pageSizeOptions={[10, 25, 50, 100]}
                    total={filteredTotal}
                    itemName="admissions"
                    onPageChange={(page) => setCurrentPage(page)}
                    onPageSizeChange={(newPageSize) => {
                      setPageSize(newPageSize)
                      setCurrentPage(1)
                    }}
                    isLoading={loading}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* Wards Tab */}
            <TabsContent value="wards" className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={() => setShowNewWard(true)}>
                  <Building2 className="mr-2 h-4 w-4" />
                  Add New Ward
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {wards.map((ward: any) => {
                  const occupiedCount = ward.occupiedBeds || 0
                  const availableCount = (ward.capacity || 0) - occupiedCount
                  const occupancyPercent = ward.capacity > 0 ? ((occupiedCount / ward.capacity) * 100).toFixed(0) : "0"

                  return (
                    <Card key={ward.id}>
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{ward.name}</CardTitle>
                          <Badge variant="outline">{ward.type}</Badge>
                        </div>
                        <CardDescription>Floor {ward.floor}</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Occupancy</span>
                            <span className="font-semibold">{occupancyPercent}%</span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary transition-all"
                              style={{ width: `${occupancyPercent}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>
                              {occupiedCount} / {ward.capacity} beds occupied
                            </span>
                            <span>{availableCount} available</span>
                          </div>
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Nurse in Charge:</span>
                            <span className="font-medium">{ward.nurseInCharge}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Contact:</span>
                            <span className="font-medium">{ward.phone}</span>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          className="w-full bg-transparent"
                          size="sm"
                          onClick={() => {
                            setSelectedWardForEdit(ward)
                            setShowEditWard(true)
                          }}
                        >
                          Edit Ward Details
                        </Button>
                      </CardContent>
                    </Card>
                  )
                })}
              </div>
            </TabsContent>

            {/* Beds Tab */}
            <TabsContent value="beds" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Bed Management</CardTitle>
                  <CardDescription>View and manage all hospital beds</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {wards.map((ward: any) => {
                      const wardBeds = ward.beds || []

                      return (
                        <div key={ward.id} className="space-y-3">
                          <h3 className="font-semibold text-lg">{ward.name}</h3>
                          <div className="grid gap-3 md:grid-cols-4 lg:grid-cols-6">
                            {wardBeds.map((bed: any) => {
                              const getStatusStyle = () => {
                                switch (bed.status) {
                                  case "available":
                                    return "border-green-500 bg-green-50 dark:bg-green-950"
                                  case "occupied":
                                    return "border-red-500 bg-red-50 dark:bg-red-950"
                                  case "maintenance":
                                    return "border-yellow-500 bg-yellow-50 dark:bg-yellow-950"
                                  case "reserved":
                                    return "border-blue-500 bg-blue-50 dark:bg-blue-950"
                                  default:
                                    return "border-gray-300"
                                }
                              }

                              return (
                                <div
                                  key={bed.id}
                                  className={`border-2 rounded-lg p-3 cursor-pointer hover:shadow-md transition-shadow ${getStatusStyle()}`}
                                  onClick={() => {
                                    setSelectedBedForEdit({ ...bed, wardName: ward.name })
                                    setShowEditBed(true)
                                  }}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-semibold text-sm">{bed.bedNumber}</span>
                                    <Bed className="h-4 w-4" />
                                  </div>
                                  <Badge variant="outline" className="text-xs mb-2">
                                    {bed.status}
                                  </Badge>
                                  <div className="text-xs text-muted-foreground">Rs {bed.dailyRate}/day</div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Dialogs */}
          <NewAdmissionDialog
            open={showNewAdmission}
            onOpenChange={setShowNewAdmission}
            patients={patients}
            doctors={doctors}
            beds={allBeds}
            onSuccess={handleSuccess}
          />

          <NewWardDialog open={showNewWard} onOpenChange={setShowNewWard} onSuccess={handleSuccess} />

          {selectedAdmission && (
            <>
              <AdmissionDetailsDialog
                open={showAdmissionDetails}
                onOpenChange={setShowAdmissionDetails}
                admissionId={selectedAdmission.id}
              />
              <UpdateAdmissionStatusDialog
                open={showUpdateStatus}
                onOpenChange={setShowUpdateStatus}
                admission={selectedAdmission}
                onSuccess={handleSuccess}
              />
              <TransferDialog
                open={showTransfer}
                onOpenChange={setShowTransfer}
                admission={selectedAdmission}
                wards={wards}
                onSuccess={handleSuccess}
              />
              <DischargeDialog
                open={showDischarge}
                onOpenChange={setShowDischarge}
                admission={selectedAdmission}
                onSuccess={handleSuccess}
              />
            </>
          )}

          {selectedWardForEdit && (
            <EditWardDialog
              open={showEditWard}
              onOpenChange={setShowEditWard}
              ward={selectedWardForEdit}
              onSuccess={handleSuccess}
            />
          )}

          {selectedBedForEdit && (
            <EditBedDialog
              open={showEditBed}
              onOpenChange={setShowEditBed}
              bed={selectedBedForEdit}
              onSuccess={handleSuccess}
            />
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
