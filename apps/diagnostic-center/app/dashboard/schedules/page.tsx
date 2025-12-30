"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Calendar, Users, CalendarOff, FileText, CalendarClock } from "lucide-react"
import { CalendarView } from "@/components/schedules/calendar-view"
import { StaffSchedules } from "@/components/schedules/staff-schedules"
import { HolidayManagement } from "@/components/schedules/holiday-management"
import { TemplateManagement } from "@/components/schedules/template-management"
import { GeneratedSlots } from "@/components/schedules/generated-slots"

export default function SchedulesPage() {
    const [activeTab, setActiveTab] = useState("calendar")

    return (
        <div className="space-y-6 p-8">
            <div>
                <h1 className="text-3xl font-bold">Schedule Management</h1>
                <p className="text-muted-foreground">
                    Manage staff schedules, holidays, and appointment slots
                </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="calendar" className="flex items-center gap-2">
                        <Calendar className="h-4 w-4" />
                        Calendar
                    </TabsTrigger>
                    <TabsTrigger value="staff" className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Staff Schedules
                    </TabsTrigger>
                    <TabsTrigger value="holidays" className="flex items-center gap-2">
                        <CalendarOff className="h-4 w-4" />
                        Holidays
                    </TabsTrigger>
                    <TabsTrigger value="templates" className="flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Templates
                    </TabsTrigger>
                    <TabsTrigger value="slots" className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4" />
                        Generated Slots
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="calendar" className="space-y-4">
                    <CalendarView />
                </TabsContent>

                <TabsContent value="staff" className="space-y-4">
                    <StaffSchedules />
                </TabsContent>

                <TabsContent value="holidays" className="space-y-4">
                    <HolidayManagement />
                </TabsContent>

                <TabsContent value="templates" className="space-y-4">
                    <TemplateManagement />
                </TabsContent>

                <TabsContent value="slots" className="space-y-4">
                    <GeneratedSlots />
                </TabsContent>
            </Tabs>
        </div>
    )
}
