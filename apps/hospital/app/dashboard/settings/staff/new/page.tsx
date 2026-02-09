/**
 * New Staff Member Page
 * Location: apps/hospital/app/dashboard/settings/staff/new/page.tsx
 */

import { StaffMemberForm } from '@/components/staff-member/staff-member-form'

export const metadata = {
  title: 'Add Staff Member | Settings',
  description: 'Add a new staff member',
}

export default function NewStaffPage() {
  return (
    <div className="container py-6">
      <StaffMemberForm mode="create" />
    </div>
  )
}
