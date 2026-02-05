/**
 * Apply Leave Page
 * Location: apps/hospital/app/dashboard/settings/leave/new/page.tsx
 * Requirements: 6.1 - Allow staff to apply for leave
 */

import { LeaveForm } from '@/components/leave/leave-form'

export const metadata = {
  title: 'Apply for Leave | Hospital Portal',
  description: 'Submit a new leave application',
}

export default function NewLeavePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Apply for Leave</h1>
        <p className="text-muted-foreground">
          Submit a new leave request for approval
        </p>
      </div>

      <LeaveForm mode="create" />
    </div>
  )
}
