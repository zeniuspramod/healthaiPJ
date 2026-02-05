/**
 * New Shift Page
 * Location: apps/hospital/app/dashboard/settings/shifts/new/page.tsx
 * Requirements: 3.1
 */

import { ShiftForm } from '@/components/shift/shift-form'

export const metadata = {
  title: 'Add Shift | Settings',
  description: 'Create a new hospital shift',
}

export default function NewShiftPage() {
  return (
    <div className="container py-6">
      <ShiftForm mode="create" />
    </div>
  )
}
