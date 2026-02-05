/**
 * Leave Management Page
 * Location: apps/hospital/app/dashboard/settings/leave/page.tsx
 * Requirements: 6.1, 6.4, 6.6, 6.10 - Leave management with calendar view
 */

import { Suspense } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui'
import {
  LeaveList,
  LeaveListSkeleton,
} from '@/components/leave/leave-list'
import {
  LeaveCalendar,
  LeaveCalendarSkeleton,
} from '@/components/leave/leave-calendar'

export const metadata = {
  title: 'Leave Management | Hospital Portal',
  description: 'Manage staff leave requests, approvals, and view leave calendar',
}

export default function LeavePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leave Management</h1>
        <p className="text-muted-foreground">
          Manage leave requests, approvals, and view department leave calendar
        </p>
      </div>

      <Tabs defaultValue="requests" className="space-y-4">
        <TabsList>
          <TabsTrigger value="requests">Leave Requests</TabsTrigger>
          <TabsTrigger value="calendar">Calendar View</TabsTrigger>
        </TabsList>

        <TabsContent value="requests">
          <Suspense fallback={<LeaveListSkeleton />}>
            <LeaveList />
          </Suspense>
        </TabsContent>

        <TabsContent value="calendar">
          <Suspense fallback={<LeaveCalendarSkeleton />}>
            <LeaveCalendar />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  )
}
