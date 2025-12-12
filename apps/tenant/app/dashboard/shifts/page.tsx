"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Clock,
  Users,
  Plus,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  CheckCircle,
  XCircle,
  Download,
} from "lucide-react"
import { formatDate } from "@/lib/utils/date-utils"

// Mock shift data
const mockShifts = [
  {
    id: "shift-1",
    staffId: "STF001",
    staffName: "Dr. Sarah Johnson",
    department: "Cardiology",
    date: new Date("2025-01-15"),
    startTime: "08:00",
    endTime: "16:00",
    type: "day",
    status: "scheduled",
  },
  {
    id: "shift-2",
    staffId: "STF002",
    staffName: "Nurse Emily Davis",
    department: "Emergency",
    date: new Date("2025-01-15"),
    startTime: "00:00",
    endTime: "08:00",
    type: "night",
    status: "scheduled",
  },
  {
    id: "shift-3",
    staffId: "STF003",
    staffName: "Dr. Michael Chen",
    department: "Emergency Medicine",
    date: new Date("2025-01-15"),
    startTime: "16:00",
    endTime: "00:00",
    type: "evening",
    status: "scheduled",
  },
  {
    id: "shift-4",
    staffId: "STF004",
    staffName: "Nurse Robert Martinez",
    department: "ICU",
    date: new Date("2025-01-15"),
    startTime: "08:00",
    endTime: "20:00",
    type: "day",
    status: "scheduled",
  },
  {
    id: "shift-5",
    staffId: "STF005",
    staffName: "Dr. Emily Rodriguez",
    department: "Neurology",
    date: new Date("2025-01-16"),
    startTime: "08:00",
    endTime: "16:00",
    type: "day",
    status: "scheduled",
  },
]

const mockShiftRequests = [
  {
    id: "req-1",
    type: "swap",
    requestedBy: "Nurse Emily Davis",
    requestedWith: "Nurse Robert Martinez",
    originalShift: "Jan 15, Night Shift (12:00 AM - 8:00 AM)",
    proposedShift: "Jan 16, Day Shift (8:00 AM - 4:00 PM)",
    reason: "Family emergency",
    status: "pending",
    date: new Date("2025-01-14"),
  },
  {
    id: "req-2",
    type: "time-off",
    requestedBy: "Dr. Sarah Johnson",
    dates: "Jan 20-22, 2025",
    reason: "Medical conference",
    status: "approved",
    date: new Date("2025-01-10"),
  },
  {
    id: "req-3",
    type: "overtime",
    requestedBy: "Dr. Michael Chen",
    shift: "Jan 15, Evening Shift",
    additionalHours: "4 hours",
    reason: "Emergency coverage needed",
    status: "approved",
    date: new Date("2025-01-14"),
  },
]

export default function ShiftsPage() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all")

  const departments = Array.from(new Set(mockShifts.map((s) => s.department)))

  const filteredShifts = mockShifts.filter((shift) => {
    const matchesDepartment = selectedDepartment === "all" || shift.department === selectedDepartment
    return matchesDepartment
  })

  const todayShifts = filteredShifts.filter((shift) => shift.date.toDateString() === selectedDate.toDateString())

  const dayShifts = todayShifts.filter((s) => s.type === "day")
  const eveningShifts = todayShifts.filter((s) => s.type === "evening")
  const nightShifts = todayShifts.filter((s) => s.type === "night")

  const pendingRequests = mockShiftRequests.filter((r) => r.status === "pending")
  const totalStaffScheduled = todayShifts.length
  const overtimeHours = 12 // Mock data

  const goToPreviousDay = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() - 1)
    setSelectedDate(newDate)
  }

  const goToNextDay = () => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() + 1)
    setSelectedDate(newDate)
  }

  const goToToday = () => {
    setSelectedDate(new Date())
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Shift & Schedule Management</h1>
              <p className="text-muted-foreground">Manage staff shifts, schedules, and requests</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2 bg-transparent">
                <Download className="h-4 w-4" />
                Export
              </Button>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Create Shift
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Staff Scheduled</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalStaffScheduled}</div>
                <p className="text-xs text-muted-foreground">For today</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Requests</CardTitle>
                <AlertCircle className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pendingRequests.length}</div>
                <p className="text-xs text-muted-foreground">Awaiting approval</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overtime Hours</CardTitle>
                <Clock className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{overtimeHours}</div>
                <p className="text-xs text-muted-foreground">This week</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Coverage</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">98%</div>
                <p className="text-xs text-muted-foreground">All departments</p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="schedule" className="space-y-4">
            <TabsList>
              <TabsTrigger value="schedule">Schedule View</TabsTrigger>
              <TabsTrigger value="requests">Shift Requests</TabsTrigger>
              <TabsTrigger value="templates">Shift Templates</TabsTrigger>
            </TabsList>

            {/* Schedule View */}
            <TabsContent value="schedule" className="space-y-4">
              {/* Date Navigation */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <Button variant="outline" size="icon" onClick={goToPreviousDay}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <div className="text-center">
                        <h3 className="text-lg font-semibold">{formatDate(selectedDate)}</h3>
                        <p className="text-sm text-muted-foreground">
                          {selectedDate.toLocaleDateString("en-US", { weekday: "long" })}
                        </p>
                      </div>
                      <Button variant="outline" size="icon" onClick={goToNextDay}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" onClick={goToToday}>
                        Today
                      </Button>
                    </div>
                    <select
                      value={selectedDepartment}
                      onChange={(e) => setSelectedDepartment(e.target.value)}
                      className="rounded-md border border-input bg-background px-3 py-2"
                    >
                      <option value="all">All Departments</option>
                      {departments.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardHeader>
              </Card>

              {/* Shift Breakdown */}
              <div className="grid gap-4 md:grid-cols-3">
                {/* Day Shifts */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-yellow-500" />
                      Day Shift
                    </CardTitle>
                    <CardDescription>8:00 AM - 4:00 PM</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {dayShifts.length > 0 ? (
                      dayShifts.map((shift) => (
                        <div key={shift.id} className="p-3 border rounded-lg space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">{shift.staffName}</p>
                              <p className="text-xs text-muted-foreground">{shift.department}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {shift.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>
                              {shift.startTime} - {shift.endTime}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Edit
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Swap
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">No shifts scheduled</p>
                    )}
                  </CardContent>
                </Card>

                {/* Evening Shifts */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-orange-500" />
                      Evening Shift
                    </CardTitle>
                    <CardDescription>4:00 PM - 12:00 AM</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {eveningShifts.length > 0 ? (
                      eveningShifts.map((shift) => (
                        <div key={shift.id} className="p-3 border rounded-lg space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">{shift.staffName}</p>
                              <p className="text-xs text-muted-foreground">{shift.department}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {shift.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>
                              {shift.startTime} - {shift.endTime}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Edit
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Swap
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">No shifts scheduled</p>
                    )}
                  </CardContent>
                </Card>

                {/* Night Shifts */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full bg-blue-500" />
                      Night Shift
                    </CardTitle>
                    <CardDescription>12:00 AM - 8:00 AM</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {nightShifts.length > 0 ? (
                      nightShifts.map((shift) => (
                        <div key={shift.id} className="p-3 border rounded-lg space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium text-sm">{shift.staffName}</p>
                              <p className="text-xs text-muted-foreground">{shift.department}</p>
                            </div>
                            <Badge variant="outline" className="text-xs">
                              {shift.status}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            <span>
                              {shift.startTime} - {shift.endTime}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Edit
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 text-xs flex-1">
                              Swap
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">No shifts scheduled</p>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Weekly Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Weekly Overview</CardTitle>
                  <CardDescription>Shift distribution for the current week</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                      (day, index) => (
                        <div key={day} className="flex items-center gap-4">
                          <div className="w-24 text-sm font-medium">{day}</div>
                          <div className="flex-1 flex gap-2">
                            <div className="flex-1 h-8 bg-yellow-100 rounded flex items-center justify-center text-xs font-medium">
                              {Math.floor(Math.random() * 10) + 5} Day
                            </div>
                            <div className="flex-1 h-8 bg-orange-100 rounded flex items-center justify-center text-xs font-medium">
                              {Math.floor(Math.random() * 8) + 3} Evening
                            </div>
                            <div className="flex-1 h-8 bg-blue-100 rounded flex items-center justify-center text-xs font-medium">
                              {Math.floor(Math.random() * 6) + 2} Night
                            </div>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Shift Requests */}
            <TabsContent value="requests" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Shift Requests</CardTitle>
                  <CardDescription>Manage shift swaps, time-off, and overtime requests</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {mockShiftRequests.map((request) => (
                      <Card key={request.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="capitalize">
                                  {request.type}
                                </Badge>
                                <Badge
                                  variant={
                                    request.status === "approved"
                                      ? "default"
                                      : request.status === "pending"
                                        ? "secondary"
                                        : "destructive"
                                  }
                                >
                                  {request.status}
                                </Badge>
                              </div>
                              <div>
                                <p className="font-medium">{request.requestedBy}</p>
                                <p className="text-sm text-muted-foreground">Requested on {formatDate(request.date)}</p>
                              </div>
                              {request.type === "swap" && (
                                <div className="text-sm space-y-1">
                                  <p>
                                    <span className="text-muted-foreground">Swap with:</span> {request.requestedWith}
                                  </p>
                                  <p>
                                    <span className="text-muted-foreground">Original:</span> {request.originalShift}
                                  </p>
                                  <p>
                                    <span className="text-muted-foreground">Proposed:</span> {request.proposedShift}
                                  </p>
                                </div>
                              )}
                              {request.type === "time-off" && (
                                <div className="text-sm">
                                  <p>
                                    <span className="text-muted-foreground">Dates:</span> {request.dates}
                                  </p>
                                </div>
                              )}
                              {request.type === "overtime" && (
                                <div className="text-sm space-y-1">
                                  <p>
                                    <span className="text-muted-foreground">Shift:</span> {request.shift}
                                  </p>
                                  <p>
                                    <span className="text-muted-foreground">Additional Hours:</span>{" "}
                                    {request.additionalHours}
                                  </p>
                                </div>
                              )}
                              <p className="text-sm">
                                <span className="text-muted-foreground">Reason:</span> {request.reason}
                              </p>
                            </div>
                            {request.status === "pending" && (
                              <div className="flex gap-2">
                                <Button size="sm" variant="default" className="gap-2">
                                  <CheckCircle className="h-4 w-4" />
                                  Approve
                                </Button>
                                <Button size="sm" variant="outline" className="gap-2 bg-transparent">
                                  <XCircle className="h-4 w-4" />
                                  Decline
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Shift Templates */}
            <TabsContent value="templates" className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Shift Templates</CardTitle>
                      <CardDescription>Pre-configured shift patterns for quick scheduling</CardDescription>
                    </div>
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      New Template
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Standard Day Shift</CardTitle>
                        <CardDescription>8:00 AM - 4:00 PM</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 8 hours</p>
                          <p className="text-muted-foreground">Break: 1 hour</p>
                          <p className="text-muted-foreground">Used by: 45 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Evening Shift</CardTitle>
                        <CardDescription>4:00 PM - 12:00 AM</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 8 hours</p>
                          <p className="text-muted-foreground">Break: 1 hour</p>
                          <p className="text-muted-foreground">Used by: 32 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Night Shift</CardTitle>
                        <CardDescription>12:00 AM - 8:00 AM</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 8 hours</p>
                          <p className="text-muted-foreground">Break: 1 hour</p>
                          <p className="text-muted-foreground">Used by: 28 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Extended Day</CardTitle>
                        <CardDescription>8:00 AM - 8:00 PM</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 12 hours</p>
                          <p className="text-muted-foreground">Break: 2 hours</p>
                          <p className="text-muted-foreground">Used by: 18 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">On-Call 24h</CardTitle>
                        <CardDescription>24-hour availability</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 24 hours</p>
                          <p className="text-muted-foreground">Type: On-call</p>
                          <p className="text-muted-foreground">Used by: 12 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Weekend Shift</CardTitle>
                        <CardDescription>10:00 AM - 6:00 PM</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <div className="text-sm">
                          <p className="text-muted-foreground">Duration: 8 hours</p>
                          <p className="text-muted-foreground">Break: 1 hour</p>
                          <p className="text-muted-foreground">Used by: 22 staff</p>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                            Edit
                          </Button>
                          <Button size="sm" className="flex-1">
                            Use
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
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
