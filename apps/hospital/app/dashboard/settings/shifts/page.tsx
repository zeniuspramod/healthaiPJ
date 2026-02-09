/**
 * Shifts Settings Page
 * Location: apps/hospital/app/dashboard/settings/shifts/page.tsx
 * Requirements: 11.8
 */

import { Suspense } from 'react'
import { ShiftList, ShiftListSkeleton } from '@/components/shift/shift-list'

export const metadata = {
  title: 'Shifts | Settings',
  description: 'Manage hospital shifts and schedules',
}

export default function ShiftsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<ShiftListSkeleton />}>
        <ShiftList />
      </Suspense>
    </div>
  )
}
