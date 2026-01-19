"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Calendar, Users, CalendarOff, MapPin, Box, Home } from "lucide-react"
import { useSearchParams } from "next/navigation"

// Components
import { CapacityBlocksTab } from "@/components/capacity/capacity-blocks-tab"
import { StaffSchedules } from "@/components/capacity/staff-schedules"
import { HolidayManagement } from "@/components/capacity/holiday-management"
import { ServiceableAreasTab } from "@/components/capacity/serviceable-areas-tab"
import { HomeCollectionTab } from "@/components/capacity/home-collection-tab"

export default function CapacityManagementPage() {
    const searchParams = useSearchParams()
    const defaultTab = searchParams.get('tab') || 'blocks'
    const [activeTab, setActiveTab] = useState(defaultTab)

    return (
        <div className="space-y-6 p-8">
            <div>
                <h1 className="text-3xl font-bold">Capacity Management</h1>
                <p className="text-muted-foreground">
                    Manage capacity blocks, schedules, holidays, and home collection slots
                </p>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
                <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="blocks" className="flex items-center gap-2">
                        <Box className="h-4 w-4" />
                        Capacity Blocks
                    </TabsTrigger>
                    <TabsTrigger value="staff" className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Staff Schedules
                    </TabsTrigger>
                    <TabsTrigger value="holidays" className="flex items-center gap-2">
                        <CalendarOff className="h-4 w-4" />
                        Holidays
                    </TabsTrigger>
                    <TabsTrigger value="home-collection" className="flex items-center gap-2">
                        <Home className="h-4 w-4" />
                        Home Collection
                    </TabsTrigger>
                    <TabsTrigger value="areas" className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        Serviceable Areas
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="blocks" className="space-y-4">
                    <CapacityBlocksTab />
                </TabsContent>

                <TabsContent value="staff" className="space-y-4">
                    <StaffSchedules />
                </TabsContent>

                <TabsContent value="holidays" className="space-y-4">
                    <HolidayManagement />
                </TabsContent>

                <TabsContent value="home-collection" className="space-y-4">
                    <HomeCollectionTab />
                </TabsContent>

                <TabsContent value="areas" className="space-y-4">
                    <ServiceableAreasTab />
                </TabsContent>
            </Tabs>
        </div>
    )
}
