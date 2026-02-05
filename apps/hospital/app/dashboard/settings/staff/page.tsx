/**
 * Staff Members Settings Page
 * Location: apps/hospital/app/dashboard/settings/staff/page.tsx
 */

import { Suspense } from 'react'
import { StaffMemberList, StaffMemberListSkeleton } from '@/components/staff-member/staff-member-list'

export const metadata = {
  title: 'Staff Members | Settings',
  description: 'Manage hospital staff members',
}

export default function StaffPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<StaffMemberListSkeleton />}>
        <StaffMemberList />
      </Suspense>
    </div>
  )
}
