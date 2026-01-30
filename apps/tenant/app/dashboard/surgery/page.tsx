"use client"

import { useState } from "react"
import { Plus, Loader2 } from "lucide-react"
import { Button } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { SurgeryCalendar } from "@/components/surgery/surgery-calendar"
import { ScheduleSurgeryDialog } from "@/components/surgery/schedule-surgery-dialog"
import { OTStatusBoard } from "@/components/surgery/ot-status-board"
import { SurgeryDetailsCard } from "@/components/surgery/surgery-details-card"
import { useSurgeries } from "@/lib/hooks/use-surgeries"
import { useOperationTheaters } from "@/lib/hooks/use-operation-theaters"
import { format } from "date-fns"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function SurgeryPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [isScheduleOpen, setIsScheduleOpen] = useState(false)

  const {
    surgeries,
    isLoading: isLoadingSurgeries,
    mutate: mutateSurgeries,
  } = useSurgeries({
    date: date ? date.toISOString() : undefined,
  })

  const { theaters, isLoading: isLoadingTheaters, mutate: mutateTheaters } = useOperationTheaters()

  // Transform surgeries data for calendar
  const calendarSurgeries =
    surgeries?.map((surgery: any) => ({
      id: surgery.id,
      patientName: `${surgery.patient?.firstName || ""} ${surgery.patient?.lastName || ""}`,
      procedure: surgery.procedure,
      surgeonName: `${surgery.surgeon?.firstName || ""} ${surgery.surgeon?.lastName || ""}`,
      scheduledDate: new Date(surgery.scheduledDate),
      status: surgery.status,
      startTime: surgery.startTime ? format(new Date(surgery.startTime), "HH:mm") : undefined,
      endTime: surgery.endTime ? format(new Date(surgery.endTime), "HH:mm") : undefined,
      estimatedDuration: surgery.estimatedDuration,
      actualDuration: surgery.actualDuration,
      priority: surgery.priority,
      otName: surgery.operationTheater?.name,
      preOpNotes: surgery.preOpNotes,
      postOpNotes: surgery.postOpNotes,
      complications: surgery.complications,
      teamMembers:
        surgery.teamMembers?.map((tm: any) => ({
          id: tm.id,
          name: `${tm.user?.firstName || ""} ${tm.user?.lastName || ""}`,
          role: tm.role,
        })) || [],
    })) || []

  // Transform theaters data for status board
  const statusTheaters =
    theaters?.map((ot: any) => {
      // Find current surgery for this OT
      const currentSurgery = Array.isArray(surgeries)
        ? surgeries.find((s: any) => s.operationTheaterId === ot.id && s.status === "in-progress")
        : undefined

      // Find next surgery for this OT
      const nextSurgery = Array.isArray(surgeries)
        ? surgeries.find((s: any) => s.operationTheaterId === ot.id && s.status === "scheduled")
        : undefined

      return {
        id: ot.id,
        name: ot.name,
        status: ot.status,
        currentSurgery: currentSurgery
          ? {
              procedure: currentSurgery.procedure,
              surgeonName: `${currentSurgery.surgeon.firstName} ${currentSurgery.surgeon.lastName}`,
              startTime: currentSurgery.startTime ? format(new Date(currentSurgery.startTime), "HH:mm") : "",
              estimatedEndTime: currentSurgery.endTime ? format(new Date(currentSurgery.endTime), "HH:mm") : "",
            }
          : undefined,
        nextSurgery: nextSurgery
          ? {
              procedure: nextSurgery.procedure,
              startTime: nextSurgery.startTime ? format(new Date(nextSurgery.startTime), "HH:mm") : "",
            }
          : undefined,
      }
    }) || []

  if (isLoadingSurgeries || isLoadingTheaters) {
    return (
      <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
        <DashboardLayout>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-[#FF6B35]" />
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "doctor", "nurse"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-[#1E3A5F]">Surgery & OT</h1>
              <p className="text-muted-foreground">Manage surgical procedures and operation theaters</p>
            </div>
            <Button onClick={() => setIsScheduleOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Schedule Surgery
            </Button>
          </div>

          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
              <TabsTrigger value="theaters">Operation Theaters</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">{/* Stats cards can go here */}</div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4">
                  <SurgeryCalendar surgeries={calendarSurgeries} selectedDate={date} onSelectDate={setDate} />
                </div>
                <div className="col-span-3 space-y-4">
                  <h3 className="font-semibold text-[#1E3A5F]">Today's Schedule</h3>
                  {calendarSurgeries.length > 0 ? (
                    calendarSurgeries.map((surgery: any) => (
                      <SurgeryDetailsCard 
                        key={surgery.id} 
                        surgery={surgery} 
                        onStatusChange={() => mutateSurgeries()}
                      />
                    ))
                  ) : (
                    <div className="text-muted-foreground text-center py-8">No surgeries scheduled for today</div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="calendar" className="space-y-4">
              <SurgeryCalendar surgeries={calendarSurgeries} selectedDate={date} onSelectDate={setDate} />
            </TabsContent>

            <TabsContent value="theaters" className="space-y-4">
              <OTStatusBoard
                theaters={statusTheaters}
                onRefresh={() => {
                  mutateTheaters()
                  mutateSurgeries()
                }}
              />
            </TabsContent>
          </Tabs>

          <ScheduleSurgeryDialog
            open={isScheduleOpen}
            onOpenChange={setIsScheduleOpen}
            onSuccess={() => mutateSurgeries()}
          />
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
