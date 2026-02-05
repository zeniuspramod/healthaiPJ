/**
 * New Department Page
 * Location: apps/hospital/app/dashboard/settings/departments/new/page.tsx
 */

import { DepartmentForm } from '@/components/department/department-form'

export const metadata = {
  title: 'Add Department | Settings',
  description: 'Create a new hospital department',
}

export default function NewDepartmentPage() {
  return (
    <div className="container py-6">
      <DepartmentForm mode="create" />
    </div>
  )
}
