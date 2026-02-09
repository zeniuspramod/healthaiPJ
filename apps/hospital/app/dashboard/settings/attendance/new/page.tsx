/**
 * New Attendance Entry Page
 * Location: apps/hospital/app/dashboard/settings/attendance/new/page.tsx
 * Requirements: 5.7 - Allow manual attendance entry by authorized staff
 */

import { AttendanceForm } from '@/components/attendance'

export const metadata = {
  title: 'Manual Attendance Entry | Hospital Portal',
  description: 'Create a manual attendance entry for staff members',
}

export default function NewAttendancePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Manual Attendance Entry</h1>
        <p className="text-muted-foreground">
          Record attendance manually for staff members
        </p>
      </div>

      <AttendanceForm mode="create" />
    </div>
  )
}
