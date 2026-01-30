"use client"

import { useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Calendar, Clock, Plus, Settings, CalendarOff, Layers } from "lucide-react"
import { useDoctors } from "@/lib/hooks/use-doctors"
import { DoctorScheduleManager } from "@/components/schedules/doctor-schedule-manager"
import { DoctorLeaveManager } from "@/components/schedules/doctor-leave-manager"
import { SlotsManagement } from "@/components/schedules/slots-management"

export default function DoctorSchedulesPage() {
  const { doctors, isLoading } = useDoctors()
  const [selectedDoctor, setSelectedDoctor] = useState<string | null>(null)
  const [showScheduleManager, setShowScheduleManager] = useState(false)
  const [showLeaveManager, setShowLeaveManager] = useState(false)
  const [showSlotsManagement, setShowSlotsManagement] = useState(false)

  const selectedDoctorData = doctors?.find(d => d.id === selectedDoctor)

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Doctor Schedules</h1>
            <p className="text-muted-foreground">
              Manage doctor working hours and generate appointment slots
            </p>
          </div>

          {/* Doctor Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Select Doctor</CardTitle>
              <CardDescription>Choose a doctor to manage their schedule</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8 text-muted-foreground">Loading doctors...</div>
              ) : doctors && doctors.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {doctors.map((doctor) => (
                    <Card
                      key={doctor.id}
                      className={`cursor-pointer transition-all hover:shadow-md ${
                        selectedDoctor === doctor.id ? "ring-2 ring-[#FF6B35]" : ""
                      }`}
                      onClick={() => setSelectedDoctor(doctor.id)}
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold">
                              Dr. {doctor.firstName} {doctor.lastName}
                            </h3>
                            <p className="text-sm text-muted-foreground">{doctor.email}</p>
                          </div>
                          {selectedDoctor === doctor.id && (
                            <Badge className="bg-[#FF6B35]">Selected</Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No doctors found. Please add doctors first.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Actions */}
          {selectedDoctor && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="cursor-pointer hover:shadow-md transition-all" onClick={() => setShowScheduleManager(true)}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-lg">
                      <Settings className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Manage Schedule</h3>
                      <p className="text-sm text-muted-foreground">
                        Set working hours
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-all" onClick={() => setShowLeaveManager(true)}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-orange-100 rounded-lg">
                      <CalendarOff className="h-6 w-6 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Leaves & Holidays</h3>
                      <p className="text-sm text-muted-foreground">
                        Manage unavailable dates
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="cursor-pointer hover:shadow-md transition-all" onClick={() => setShowSlotsManagement(true)}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-purple-100 rounded-lg">
                      <Layers className="h-6 w-6 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">Slots Management</h3>
                      <p className="text-sm text-muted-foreground">
                        Generate & manage slots
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Info Cards */}
          {!selectedDoctor && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-8 w-8 text-[#FF6B35]" />
                    <div>
                      <p className="text-2xl font-bold">{doctors?.length || 0}</p>
                      <p className="text-sm text-muted-foreground">Total Doctors</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Clock className="h-8 w-8 text-blue-600" />
                    <div>
                      <p className="text-2xl font-bold">-</p>
                      <p className="text-sm text-muted-foreground">Active Schedules</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Plus className="h-8 w-8 text-green-600" />
                    <div>
                      <p className="text-2xl font-bold">-</p>
                      <p className="text-sm text-muted-foreground">Available Slots</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Dialogs */}
        {selectedDoctorData && (
          <>
            <DoctorScheduleManager
              doctor={selectedDoctorData}
              open={showScheduleManager}
              onOpenChange={setShowScheduleManager}
            />
            <DoctorLeaveManager
              doctor={selectedDoctorData}
              open={showLeaveManager}
              onOpenChange={setShowLeaveManager}
            />
            <SlotsManagement
              doctor={selectedDoctorData}
              open={showSlotsManagement}
              onOpenChange={setShowSlotsManagement}
            />
          </>
        )}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
