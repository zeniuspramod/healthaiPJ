"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import { UserPlus, Search, Clock, Activity, CheckCircle, Users, Stethoscope, Loader2 } from "lucide-react"
import { formatTime, formatDateTime } from "@/lib/utils/date-utils"
import Link from "next/link"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { RegisterWalkinDialog } from "@/components/outpatient/register-walkin-dialog"
import { StartConsultationDialog } from "@/components/outpatient/start-consultation-dialog"
import { CompleteConsultationDialog } from "@/components/outpatient/complete-consultation-dialog"
import { VisitDetailsDialog } from "@/components/outpatient/visit-details-dialog"
import { usePatients } from "@/lib/hooks/use-patients"
import { useDoctors } from "@/lib/hooks/use-doctors"

export default function OutpatientPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Dialog states
  const [showRegisterDialog, setShowRegisterDialog] = useState(false)
  const [showStartDialog, setShowStartDialog] = useState(false)
  const [showCompleteDialog, setShowCompleteDialog] = useState(false)
  const [showDetailsDialog, setShowDetailsDialog] = useState(false)
  const [selectedVisit, setSelectedVisit] = useState<any>(null)

  // Data hooks
  const { patients } = usePatients({ limit: 100 })
  const { doctors } = useDoctors()

  // Fetch visits from API
  const fetchVisits = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/outpatient/visits?status=all")
      console.log("API Response status:", response.status)
      if (response.ok) {
        const data = await response.json()
        console.log("API Response data:", data)
        const visitsArray = Array.isArray(data) ? data : data.visits || []
        console.log("Fetched visits:", visitsArray)
        console.log("Total visits:", visitsArray.length)
        setVisits(visitsArray)
      } else {
        console.error("API returned error:", response.status, response.statusText)
      }
    } catch (error) {
      console.error("Failed to fetch outpatient visits:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVisits()
  }, [])

  // Reset to page 1 when search or status filter changes
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedStatus])

  const handleSuccess = () => {
    fetchVisits()
    setSelectedVisit(null)
  }

  // Filter for today's visits
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const todayVisits = visits.filter((v) => {
    const visitDate = new Date(v.visitDate)
    return visitDate >= today && visitDate < tomorrow
  })

  console.log("Today's date:", today)
  console.log("All visits:", visits.length)
  console.log("Today's visits:", todayVisits.length)
  console.log("Today's visits data:", todayVisits)

  // For queue tab, filter today's visits by search and status
  const filteredVisits = todayVisits.filter((visit) => {
    const patient = visit.patient
    const matchesSearch =
      !searchQuery ||
      patient?.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.mrn?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      visit.queueNumber?.toString().includes(searchQuery)

    const matchesStatus = selectedStatus === "all" || visit.status === selectedStatus

    return matchesSearch && matchesStatus
  })

  console.log("Filtered visits:", filteredVisits.length)
  console.log("Selected status:", selectedStatus)
  console.log("Search query:", searchQuery)

  // Update total count based on filtered results
  const filteredTotal = filteredVisits.length

  // Apply pagination to filtered results
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const paginatedVisits = filteredVisits.slice(startIndex, endIndex)

  const getStatusColor = (status: string) => {
    switch (status) {
      case "waiting":
        return "bg-yellow-500"
      case "in-consultation":
        return "bg-blue-500"
      case "completed":
        return "bg-green-500"
      case "cancelled":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const getVisitTypeColor = (type: string) => {
    switch (type) {
      case "new":
        return "bg-purple-500"
      case "follow-up":
        return "bg-blue-500"
      case "emergency":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const waitingCount = todayVisits.filter((v) => v.status === "waiting").length
  const inConsultationCount = todayVisits.filter((v) => v.status === "in-consultation").length
  const completedCount = todayVisits.filter((v) => v.status === "completed").length

  // Calculate revenue by parsing consultation fee from notes
  const totalRevenue = todayVisits
    .filter((v) => v.status === "completed")
    .reduce((sum, v) => {
      // Try to parse fee from notes
      const feeMatch = v.notes?.match(/CONSULTATION FEE: ₹(\d+(?:\.\d+)?)/)
      const fee = feeMatch ? parseFloat(feeMatch[1]) : 0
      return sum + fee
    }, 0)

  const calculateWaitTime = (checkInTime: string | Date, consultationStartTime?: string | Date) => {
    if (!checkInTime) return 0
    const start = consultationStartTime ? new Date(consultationStartTime) : new Date()
    const checkIn = new Date(checkInTime)
    const diff = start.getTime() - checkIn.getTime()
    return Math.floor(diff / (1000 * 60))
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6 p-8">
          {/* Header Section - Standardized */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Outpatient Department</h1>
              <p className="text-muted-foreground">Manage OPD consultations and patient queue</p>
            </div>
            <Button onClick={() => setShowRegisterDialog(true)}>
              <UserPlus className="mr-2 h-4 w-4" />
              Register Walk-in Patient
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Waiting</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{waitingCount}</div>
                <p className="text-xs text-muted-foreground">Patients in queue</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Consultation</CardTitle>
                <Stethoscope className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{inConsultationCount}</div>
                <p className="text-xs text-muted-foreground">Currently consulting</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{completedCount}</div>
                <p className="text-xs text-muted-foreground">Consultations finished</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">₹{totalRevenue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground">From {completedCount} consultations</p>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <Tabs defaultValue="queue" className="space-y-4">
            <TabsList>
              <TabsTrigger value="queue">Patient Queue</TabsTrigger>
              <TabsTrigger value="history">Consultation History</TabsTrigger>
              <TabsTrigger value="doctors">Doctor Schedules</TabsTrigger>
            </TabsList>

            {/* Queue Tab */}
            <TabsContent value="queue" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Today's Patient Queue</CardTitle>
                      <CardDescription>Real-time consultation queue and status</CardDescription>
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
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                      >
                        <option value="all">All Status</option>
                        <option value="waiting">Waiting</option>
                        <option value="in-consultation">In Consultation</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {paginatedVisits.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                          No patients in queue. Register a walk-in patient to get started.
                        </div>
                      ) : (
                        paginatedVisits.map((visit) => {
                          const patient = visit.patient
                          const doctor = doctors.find((d) => d.id === visit.doctorId)
                          const waitTime = calculateWaitTime(visit.checkInTime, visit.consultationStartTime)

                          return (
                            <div
                              key={visit.id}
                              className="flex items-center justify-between border-b pb-4 last:border-0"
                            >
                              <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white font-bold text-lg">
                                  {visit.queueNumber}
                                </div>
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
                                    <Badge className={`${getStatusColor(visit.status)} text-white text-xs`}>
                                      {visit.status}
                                    </Badge>
                                    <Badge className={`${getVisitTypeColor(visit.visitType)} text-white text-xs`}>
                                      {visit.visitType}
                                    </Badge>
                                  </div>
                                  <div className="text-sm text-muted-foreground">
                                    <span className="font-medium">Chief Complaint:</span> {visit.chiefComplaint}
                                  </div>
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    <span>
                                      <Users className="inline h-3 w-3 mr-1" />
                                      Dr. {doctor?.firstName} {doctor?.lastName}
                                    </span>
                                    <span>
                                      <Clock className="inline h-3 w-3 mr-1" />
                                      Check-in: {formatTime(visit.checkInTime)}
                                    </span>
                                    {visit.status === "waiting" && (
                                      <span className="text-yellow-600 font-medium">Waiting: {waitTime} mins</span>
                                    )}
                                    {visit.consultationStartTime && (
                                      <span>
                                        <Stethoscope className="inline h-3 w-3 mr-1" />
                                        Started: {formatTime(visit.consultationStartTime)}
                                      </span>
                                    )}
                                  </div>
                                  {visit.vitalSigns && (
                                    <div className="flex items-center gap-3 text-xs">
                                      <span>BP: {visit.vitalSigns.bloodPressure}</span>
                                      <span>Temp: {visit.vitalSigns.temperature}°F</span>
                                      <span>HR: {visit.vitalSigns.heartRate} bpm</span>
                                      <span>SpO2: {visit.vitalSigns.oxygenSaturation}%</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="flex gap-2">
                                {visit.status === "waiting" && (
                                  <Button
                                    size="sm"
                                    onClick={() => {
                                      setSelectedVisit(visit)
                                      setShowStartDialog(true)
                                    }}
                                  >
                                    Start Consultation
                                  </Button>
                                )}
                                {visit.status === "in-consultation" && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setSelectedVisit(visit)
                                      setShowCompleteDialog(true)
                                    }}
                                  >
                                    Complete
                                  </Button>
                                )}
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedVisit(visit)
                                    setShowDetailsDialog(true)
                                  }}
                                >
                                  View Details
                                </Button>
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}

                  {/* Pagination */}
                  {!loading && filteredTotal > 0 && (
                    <Pagination
                      currentPage={currentPage}
                      totalPages={Math.max(1, Math.ceil(filteredTotal / pageSize))}
                      pageSize={pageSize}
                      pageSizeOptions={[10, 25, 50, 100]}
                      total={filteredTotal}
                      itemName="visits"
                      onPageChange={(page) => setCurrentPage(page)}
                      onPageSizeChange={(newPageSize) => {
                        setPageSize(newPageSize)
                        setCurrentPage(1)
                      }}
                      isLoading={loading}
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* History Tab */}
            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Consultation History</CardTitle>
                  <CardDescription>Past outpatient consultations and records</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {visits
                      .filter((v: any) => v.status === "completed")
                      .map((visit: any) => {
                        const patient = visit.patient
                        const doctor = doctors.find((d) => d.id === visit.doctorId)

                        // Parse consultation fee from notes
                        const feeMatch = visit.notes?.match(/CONSULTATION FEE: ₹(\d+(?:\.\d+)?)/)
                        const consultationFee = feeMatch ? parseFloat(feeMatch[1]) : 0

                        return (
                          <div key={visit.id} className="border-b pb-4 last:border-0">
                            <div className="flex items-start justify-between">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold">
                                    {patient?.firstName} {patient?.lastName}
                                  </span>
                                  <Badge variant="outline">{patient?.mrn}</Badge>
                                  <Badge className="bg-green-500 text-white">Completed</Badge>
                                </div>
                                <div className="text-sm space-y-1">
                                  <div>
                                    <span className="text-muted-foreground">Date:</span>{" "}
                                    {formatDateTime(visit.visitDate)}
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Doctor:</span> Dr. {doctor?.firstName}{" "}
                                    {doctor?.lastName}
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Diagnosis:</span> {visit.diagnosis}
                                  </div>
                                  {visit.prescription && (
                                    <div>
                                      <span className="text-muted-foreground">Prescriptions:</span>{" "}
                                      {visit.prescription.split("\n").slice(0, 2).join(", ")}
                                      {visit.prescription.split("\n").length > 2 && "..."}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold text-lg">₹{consultationFee.toLocaleString()}</div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="mt-2 bg-transparent"
                                  onClick={() => {
                                    setSelectedVisit(visit)
                                    setShowDetailsDialog(true)
                                  }}
                                >
                                  View Full Record
                                </Button>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Doctor Schedules Tab */}
            <TabsContent value="doctors" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Doctor Availability</CardTitle>
                  <CardDescription>Today's OPD doctor schedules and patient load</CardDescription>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-center py-12">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {doctors.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">No doctors available</div>
                      ) : (
                        doctors.map((doc) => {
                          const doctorVisits = todayVisits.filter((v) => v.doctorId === doc.id)
                          const waiting = doctorVisits.filter((v) => v.status === "waiting").length
                          const consulting = doctorVisits.filter((v) => v.status === "in-consultation").length
                          const completed = doctorVisits.filter((v) => v.status === "completed").length

                          return (
                            <div key={doc.id} className="border rounded-lg p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div>
                                  <h3 className="font-semibold">
                                    Dr. {doc.firstName} {doc.lastName}
                                  </h3>
                                  <p className="text-sm text-muted-foreground">{doc.email}</p>
                                </div>
                                <Badge variant="outline">{doctorVisits.length} patients today</Badge>
                              </div>
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div className="text-center p-2 bg-yellow-50 dark:bg-yellow-950 rounded">
                                  <div className="font-bold text-lg">{waiting}</div>
                                  <div className="text-muted-foreground">Waiting</div>
                                </div>
                                <div className="text-center p-2 bg-blue-50 dark:bg-blue-950 rounded">
                                  <div className="font-bold text-lg">{consulting}</div>
                                  <div className="text-muted-foreground">Consulting</div>
                                </div>
                                <div className="text-center p-2 bg-green-50 dark:bg-green-950 rounded">
                                  <div className="font-bold text-lg">{completed}</div>
                                  <div className="text-muted-foreground">Completed</div>
                                </div>
                              </div>
                            </div>
                          )
                        })
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Dialogs */}
          <RegisterWalkinDialog
            open={showRegisterDialog}
            onOpenChange={setShowRegisterDialog}
            patients={patients}
            doctors={doctors}
            onSuccess={handleSuccess}
          />

          {selectedVisit && (
            <>
              <StartConsultationDialog
                open={showStartDialog}
                onOpenChange={setShowStartDialog}
                visit={selectedVisit}
                onSuccess={handleSuccess}
              />

              <CompleteConsultationDialog
                open={showCompleteDialog}
                onOpenChange={setShowCompleteDialog}
                visit={selectedVisit}
                onSuccess={handleSuccess}
              />

              <VisitDetailsDialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog} visit={selectedVisit} />
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
