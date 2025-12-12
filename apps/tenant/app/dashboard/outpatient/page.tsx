"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserPlus, Search, Clock, Activity, CheckCircle, Users, Stethoscope } from "lucide-react"
import { formatTime, formatDateTime } from "@/lib/utils/date-utils"
import Link from "next/link"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function OutpatientPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedStatus, setSelectedStatus] = useState<string>("all")
  const [visits, setVisits] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Fetch visits from API
  useEffect(() => {
    const fetchVisits = async () => {
      try {
        setLoading(true)
        const response = await fetch("/api/outpatient/visits")
        if (response.ok) {
          const data = await response.json()
          setVisits(data.visits || [])
        }
      } catch (error) {
        console.error("Failed to fetch outpatient visits:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchVisits()
  }, [])

  // Filter for today's visits
  const today = new Date().toDateString()
  const todayVisits = visits.filter((v) => new Date(v.visitDate).toDateString() === today)

  const filteredVisits = visits.filter((visit) => {
    const patient = visit.patient
    const matchesSearch =
      patient?.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      patient?.mrn?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      visit.queueNumber?.toString().includes(searchQuery)

    const matchesStatus = selectedStatus === "all" || visit.status === selectedStatus

    return matchesSearch && matchesStatus
  })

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
  const totalRevenue = todayVisits
    .filter((v) => v.status === "completed")
    .reduce((sum, v) => sum + (v.consultationFee || 0), 0)

  const calculateWaitTime = (checkInTime: Date, consultationStartTime?: Date) => {
    const start = consultationStartTime || new Date()
    const diff = start.getTime() - new Date(checkInTime).getTime()
    return Math.floor(diff / (1000 * 60))
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse", "receptionist"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Outpatient Department</h1>
              <p className="text-muted-foreground">Manage OPD consultations and patient queue</p>
            </div>
            <Button className="gap-2">
              <UserPlus className="h-4 w-4" />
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
                <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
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
                  <div className="space-y-4">
                    {filteredVisits.map((visit) => {
                      const patient = visit.patient
                      const doctor = visit.doctor
                      const waitTime = calculateWaitTime(visit.checkInTime, visit.consultationStartTime)

                      return (
                        <div key={visit.id} className="flex items-center justify-between border-b pb-4 last:border-0">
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
                            {visit.status === "waiting" && <Button size="sm">Start Consultation</Button>}
                            {visit.status === "in-consultation" && (
                              <Button size="sm" variant="outline">
                                Complete
                              </Button>
                            )}
                            <Button variant="outline" size="sm">
                              View Details
                            </Button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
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
                        const doctor = visit.doctor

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
                                  {visit.prescriptions && visit.prescriptions.length > 0 && (
                                    <div>
                                      <span className="text-muted-foreground">Prescriptions:</span>{" "}
                                      {visit.prescriptions.map((p: any) => p.medication).join(", ")}
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold text-lg">${visit.consultationFee}</div>
                                <Button variant="outline" size="sm" className="mt-2 bg-transparent">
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
                  <div className="space-y-4">
                    {[
                      { doctor: "doc-1", name: "Dr. Sarah Smith", specialty: "Cardiology" },
                      { doctor: "doc-2", name: "Dr. Michael Johnson", specialty: "Pediatrics" },
                      { doctor: "doc-3", name: "Dr. Priya Patel", specialty: "Internal Medicine" },
                    ].map((doc) => {
                      const doctorVisits = todayVisits.filter((v) => v.doctorId === doc.doctor)
                      const waiting = doctorVisits.filter((v) => v.status === "waiting").length
                      const consulting = doctorVisits.filter((v) => v.status === "in-consultation").length
                      const completed = doctorVisits.filter((v) => v.status === "completed").length

                      return (
                        <div key={doc.doctor} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <div>
                              <h3 className="font-semibold">{doc.name}</h3>
                              <p className="text-sm text-muted-foreground">{doc.specialty}</p>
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
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
