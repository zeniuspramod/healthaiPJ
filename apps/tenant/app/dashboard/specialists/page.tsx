"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Users, Search, Phone, Mail, Award, Clock, Calendar, AlertCircle, CheckCircle, UserPlus } from "lucide-react"
import { mockStaffMembers } from "@/lib/mock-data"
import { formatTime } from "@/lib/utils/date-utils"

// Mock on-call schedule data
const mockOnCallSchedule = [
  {
    id: "oc-1",
    specialization: "Cardiology",
    staffId: "STF001",
    staffName: "Dr. Sarah Johnson",
    startTime: new Date("2025-01-15T08:00:00"),
    endTime: new Date("2025-01-15T20:00:00"),
    status: "active",
    priority: "primary",
  },
  {
    id: "oc-2",
    specialization: "Emergency Medicine",
    staffId: "STF003",
    staffName: "Dr. Michael Chen",
    startTime: new Date("2025-01-15T00:00:00"),
    endTime: new Date("2025-01-16T00:00:00"),
    status: "active",
    priority: "primary",
  },
  {
    id: "oc-3",
    specialization: "Neurology",
    staffId: "STF005",
    staffName: "Dr. Emily Rodriguez",
    startTime: new Date("2025-01-15T18:00:00"),
    endTime: new Date("2025-01-16T08:00:00"),
    status: "active",
    priority: "primary",
  },
  {
    id: "oc-4",
    specialization: "Pediatrics",
    staffId: "STF007",
    staffName: "Dr. James Wilson",
    startTime: new Date("2025-01-15T08:00:00"),
    endTime: new Date("2025-01-15T18:00:00"),
    status: "active",
    priority: "primary",
  },
]

export default function SpecialistsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("all")

  interface StaffMember {
    id: string
    firstName: string
    lastName: string
    role: string
    specialization?: string
    employeeId: string
    email: string
    phone: string
    isActive: boolean
    experience: number
  }

  // Get all doctors with specializations
  const specialists = (mockStaffMembers as unknown as StaffMember[]).filter((staff) => staff.role === "doctor" && staff.specialization)

  // Get unique specializations
  const specializations = Array.from(new Set(specialists.map((s) => s.specialization).filter(Boolean)))

  const filteredSpecialists = specialists.filter((specialist) => {
    const matchesSearch =
      specialist.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      specialist.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      specialist.specialization?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesSpecialty = selectedSpecialty === "all" || specialist.specialization === selectedSpecialty

    return matchesSearch && matchesSpecialty
  })

  // Group specialists by specialization
  const specialistsBySpecialty = specializations.reduce(
    (acc, specialty) => {
      acc[specialty!] = specialists.filter((s) => s.specialization === specialty)
      return acc
    },
    {} as Record<string, StaffMember[]>,
  )

  const activeOnCall = mockOnCallSchedule.filter((schedule) => schedule.status === "active")

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Specialists & On-Call</h1>
              <p className="text-muted-foreground">Manage specialists and on-call schedules</p>
            </div>
            <Button className="gap-2">
              <UserPlus className="h-4 w-4" />
              Add Specialist
            </Button>
          </div>

          {/* Stats Cards */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Specialists</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{specialists.length}</div>
                <p className="text-xs text-muted-foreground">{specializations.length} specializations</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">On-Call Now</CardTitle>
                <Clock className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeOnCall.length}</div>
                <p className="text-xs text-muted-foreground">Active shifts</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{specialists.filter((s) => s.isActive).length}</div>
                <p className="text-xs text-muted-foreground">Ready for consultation</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Emergency Contact</CardTitle>
                <AlertCircle className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">24/7</div>
                <p className="text-xs text-muted-foreground">Always available</p>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="specialists" className="space-y-4">
            <TabsList>
              <TabsTrigger value="specialists">Specialists Directory</TabsTrigger>
              <TabsTrigger value="on-call">On-Call Schedule</TabsTrigger>
              <TabsTrigger value="by-specialty">By Specialty</TabsTrigger>
            </TabsList>

            {/* Specialists Directory */}
            <TabsContent value="specialists" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Specialists Directory</CardTitle>
                  <CardDescription>Search and filter medical specialists</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-4 md:flex-row">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Search by name or specialty..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <select
                      value={selectedSpecialty}
                      onChange={(e) => setSelectedSpecialty(e.target.value)}
                      className="rounded-md border border-input bg-background px-3 py-2"
                    >
                      <option value="all">All Specialties</option>
                      {specializations.map((specialty) => (
                        <option key={specialty} value={specialty!}>
                          {specialty}
                        </option>
                      ))}
                    </select>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredSpecialists.map((specialist) => (
                  <Card key={specialist.id} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
                            {specialist.firstName[0]}
                            {specialist.lastName[0]}
                          </div>
                          <div>
                            <CardTitle className="text-lg">
                              Dr. {specialist.firstName} {specialist.lastName}
                            </CardTitle>
                            <p className="text-sm text-muted-foreground">{specialist.employeeId}</p>
                          </div>
                        </div>
                        <Badge variant={specialist.isActive ? "default" : "secondary"}>
                          {specialist.isActive ? "Available" : "Off Duty"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <Award className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{specialist.specialization}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="truncate">{specialist.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span>{specialist.phone}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>{specialist.experience} years experience</span>
                      </div>
                      <div className="flex gap-2 pt-2">
                        <Button variant="outline" size="sm" className="flex-1 bg-transparent">
                          View Profile
                        </Button>
                        <Button size="sm" className="flex-1">
                          Contact
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>

            {/* On-Call Schedule */}
            <TabsContent value="on-call" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Current On-Call Schedule</CardTitle>
                  <CardDescription>Specialists currently on-call for emergencies</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {activeOnCall.map((schedule) => {
                      const specialist = specialists.find((s) => s.employeeId === schedule.staffId)
                      return (
                        <Card key={schedule.id} className="border-l-4 border-l-green-600">
                          <CardContent className="pt-6">
                            <div className="flex items-start justify-between">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <h3 className="font-semibold text-lg">{schedule.staffName}</h3>
                                  <Badge variant="default" className="bg-green-600">
                                    On-Call
                                  </Badge>
                                  <Badge variant="outline">{schedule.priority}</Badge>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Award className="h-4 w-4" />
                                  <span>{schedule.specialization}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                  <Clock className="h-4 w-4" />
                                  <span>
                                    {formatTime(schedule.startTime)} - {formatTime(schedule.endTime)}
                                  </span>
                                </div>
                                {specialist && (
                                  <div className="flex items-center gap-4 pt-2">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Phone className="h-4 w-4 text-muted-foreground" />
                                      <span className="font-medium">{specialist.phone}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                      <Mail className="h-4 w-4 text-muted-foreground" />
                                      <span>{specialist.email}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <Button variant="outline" size="sm">
                                  Call Now
                                </Button>
                                <Button variant="outline" size="sm">
                                  Message
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Upcoming On-Call Shifts</CardTitle>
                  <CardDescription>Scheduled on-call rotations for the next 7 days</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between py-3 border-b">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Dr. Sarah Johnson - Cardiology</p>
                          <p className="text-sm text-muted-foreground">Tomorrow, 8:00 AM - 8:00 PM</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </div>
                    <div className="flex items-center justify-between py-3 border-b">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Dr. Michael Chen - Emergency Medicine</p>
                          <p className="text-sm text-muted-foreground">Jan 17, 12:00 AM - 11:59 PM</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </div>
                    <div className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">Dr. Emily Rodriguez - Neurology</p>
                          <p className="text-sm text-muted-foreground">Jan 18, 6:00 PM - 8:00 AM</p>
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* By Specialty */}
            <TabsContent value="by-specialty" className="space-y-4">
              {specializations.map((specialty) => {
                const specialtyStaff = specialistsBySpecialty[specialty!]
                return (
                  <Card key={specialty}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle>{specialty}</CardTitle>
                          <CardDescription>{specialtyStaff.length} specialists available</CardDescription>
                        </div>
                        <Button variant="outline" size="sm">
                          View All
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {specialtyStaff.slice(0, 3).map((specialist) => (
                          <div key={specialist.id} className="flex items-center gap-3 p-3 border rounded-lg">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-sm">
                              {specialist.firstName[0]}
                              {specialist.lastName[0]}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm">
                                Dr. {specialist.firstName} {specialist.lastName}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">{specialist.email}</p>
                            </div>
                            <Badge variant={specialist.isActive ? "default" : "secondary"} className="text-xs">
                              {specialist.isActive ? "Available" : "Off"}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </TabsContent>
          </Tabs>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

