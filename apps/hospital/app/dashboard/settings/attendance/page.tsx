/**
 * Attendance Management Page
 * Location: apps/hospital/app/dashboard/settings/attendance/page.tsx
 * Requirements: 5.6 - Display attendance summary by staff member and date range
 */

import { Suspense } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui'
import {
  AttendanceList,
  AttendanceListSkeleton,
  AttendanceSummary,
  AttendanceSummarySkeleton,
} from '@/components/attendance'

export const metadata = {
  title: 'Attendance Management | Hospital Portal',
  description: 'Manage staff attendance records, view summaries, and export data',
}

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Attendance Management</h1>
        <p className="text-muted-foreground">
          Track staff attendance, view summaries, and export data for payroll
        </p>
      </div>

      <Tabs defaultValue="records" className="space-y-4">
        <TabsList>
          <TabsTrigger value="records">Attendance Records</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
        </TabsList>

        <TabsContent value="records">
          <Suspense fallback={<AttendanceListSkeleton />}>
            <AttendanceList />
          </Suspense>
        </TabsContent>

        <TabsContent value="summary">
          <Suspense fallback={<AttendanceSummarySkeleton />}>
            <AttendanceSummary />
          </Suspense>
        </TabsContent>
      </Tabs>
    </div>
  )
}
